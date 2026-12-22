// ==========================================
// FILE: backend/tests/dashboard.test.ts
// PURPOSE: The organiser's overview: this week against last week, the next events, and what needs attention.
// ==========================================
import { beforeEach, describe, expect, it } from "vitest";
import { prisma } from "../src/config/database";
import { trendOf, weekWindows } from "../src/modules/sellers/dashboard.rules";
import { api, authHeader, createEventWithTicket, createSeller, createUser, payOrder, resetDb } from "./helpers";

beforeEach(resetDb);

type Person = { id: string; email: string; role: "USER" | "SELLER" | "ADMIN" };
const DAY = 24 * 60 * 60 * 1000;

async function setup() {
  const seller = await createSeller();
  const { event, ticket } = await createEventWithTicket({ sellerProfileId: seller.profile.id, quantity: 100, priceCents: 10_000 });
  return { seller, event, ticket };
}

async function buyAndPay(buyer: Person, ticketTypeId: string, quantity: number) {
  const res = await api().post("/api/v1/orders").set(authHeader(buyer)).send({ items: [{ ticketTypeId, quantity }] });
  expect(res.status).toBe(201);
  expect((await payOrder(res.body.data)).status).toBe(200);
  return res.body.data as { id: string };
}

const dashboard = (user: Person) => api().get("/api/v1/sellers/dashboard").set(authHeader(user));

describe("dashboard rules", () => {
  it("compares this week with last week", () => {
    expect(trendOf(12, 10)).toEqual({ direction: "up", percent: 20 });
    expect(trendOf(5, 10)).toEqual({ direction: "down", percent: 50 });
    expect(trendOf(10, 10)).toEqual({ direction: "same", percent: null });
    expect(trendOf(3, 0)).toEqual({ direction: "new", percent: null });
    expect(trendOf(0, 0)).toEqual({ direction: "same", percent: null });
  });

  it("makes two windows of seven days", () => {
    const { thisWeekStart, lastWeekStart } = weekWindows(new Date("2026-12-20T12:00:00Z"));
    expect(thisWeekStart.toISOString()).toBe("2026-12-13T12:00:00.000Z");
    expect(lastWeekStart.toISOString()).toBe("2026-12-06T12:00:00.000Z");
  });
});

describe("this week and last week", () => {
  it("adds up paid orders of the last 7 days and compares them with the 7 before", async () => {
    const { seller, ticket } = await setup();
    const [a, b, c, d] = await Promise.all([createUser("USER"), createUser("USER"), createUser("USER"), createUser("USER")]);
    await buyAndPay(a, ticket.id, 2); // this week
    await buyAndPay(b, ticket.id, 1); // this week
    const lastWeek = await buyAndPay(c, ticket.id, 1);
    const tooOld = await buyAndPay(d, ticket.id, 5);
    await prisma.order.update({ where: { id: lastWeek.id }, data: { paidAt: new Date(Date.now() - 10 * DAY) } });
    await prisma.order.update({ where: { id: tooOld.id }, data: { paidAt: new Date(Date.now() - 30 * DAY) } });

    const res = await dashboard(seller.user);
    expect(res.status).toBe(200);
    expect(res.headers["cache-control"]).toContain("no-store");
    expect(res.body.data.week.tickets).toEqual({ value: 3, trend: { direction: "up", percent: 200 } });
    expect(res.body.data.week.revenueCents.value).toBe(30_000);
    expect(res.body.data.week.orders.value).toBe(2);
  });

  it("ignores unpaid orders, free tickets given out and refunded orders", async () => {
    const { seller, ticket } = await setup();
    const [a, b, c] = await Promise.all([createUser("USER"), createUser("USER"), createUser("USER")]);
    await api().post("/api/v1/orders").set(authHeader(a)).send({ items: [{ ticketTypeId: ticket.id, quantity: 2 }] }); // held, not paid
    const comp = await buyAndPay(b, ticket.id, 1);
    const refunded = await buyAndPay(c, ticket.id, 1);
    await prisma.order.update({ where: { id: comp.id }, data: { isComp: true } });
    await prisma.order.update({ where: { id: refunded.id }, data: { status: "REFUNDED", refundedAt: new Date() } });

    const res = await dashboard(seller.user);
    expect(res.body.data.week.tickets.value).toBe(0);
    expect(res.body.data.week.revenueCents.value).toBe(0);
  });
});

describe("upcoming events", () => {
  it("lists the next live events soonest first, with how full they are", async () => {
    const { seller, event, ticket } = await setup();
    const buyer = await createUser("USER");
    await buyAndPay(buyer, ticket.id, 4);

    const later = await createEventWithTicket({ sellerProfileId: seller.profile.id, quantity: 10, priceCents: 0 });
    await prisma.event.update({ where: { id: later.event.id }, data: { startsAt: new Date(Date.now() + 40 * DAY), endsAt: new Date(Date.now() + 41 * DAY) } });
    await prisma.event.update({ where: { id: event.id }, data: { startsAt: new Date(Date.now() + 3 * DAY), endsAt: new Date(Date.now() + 4 * DAY) } });

    // An event that is over, and a draft, are not "upcoming".
    const over = await createEventWithTicket({ sellerProfileId: seller.profile.id, quantity: 5, priceCents: 0 });
    await prisma.event.update({ where: { id: over.event.id }, data: { startsAt: new Date(Date.now() - 3 * DAY), endsAt: new Date(Date.now() - 2 * DAY) } });

    const res = await dashboard(seller.user);
    expect(res.body.data.activeEvents).toBe(2);
    expect(res.body.data.upcoming.map((e: { id: string }) => e.id)).toEqual([event.id, later.event.id]);
    expect(res.body.data.upcoming[0]).toMatchObject({ capacity: 100, taken: 4 });
  });
});

describe("what needs attention", () => {
  it("counts pending refund requests and people on waitlists, by event", async () => {
    const { seller, event, ticket } = await setup();
    const buyer = await createUser("USER");
    const order = await buyAndPay(buyer, ticket.id, 1);
    await prisma.refundRequest.create({ data: { orderId: order.id, userId: buyer.id, eventId: event.id, reason: "Cannot attend", status: "PENDING" } });
    await prisma.refundRequest.create({ data: { orderId: order.id, userId: buyer.id, eventId: event.id, reason: "Declined one", status: "DECLINED" } });
    const waiter = await createUser("USER");
    await prisma.waitlistEntry.create({ data: { eventId: event.id, userId: waiter.id, quantity: 2 } });

    const res = await dashboard(seller.user);
    expect(res.body.data.attention.refunds.total).toBe(1);
    expect(res.body.data.attention.refunds.events[0]).toMatchObject({ id: event.id, count: 1 });
    expect(res.body.data.attention.waitlist.total).toBe(1);
  });

  it("lists events that need changes and drafts with no tickets", async () => {
    const { seller, event } = await setup();
    await prisma.event.update({ where: { id: event.id }, data: { status: "REJECTED" } });
    await prisma.event.create({
      data: {
        sellerId: seller.profile.id,
        title: "Empty draft",
        slug: `empty-draft-${Date.now()}`,
        description: "Nothing yet",
        venue: "TBD",
        city: "Nairobi",
        country: "Kenya",
        startsAt: new Date(Date.now() + 10 * DAY),
        endsAt: new Date(Date.now() + 11 * DAY),
        status: "DRAFT",
      },
    });

    const res = await dashboard(seller.user);
    expect(res.body.data.attention.needsChanges.map((e: { id: string }) => e.id)).toEqual([event.id]);
    expect(res.body.data.attention.emptyDrafts.map((e: { title: string }) => e.title)).toEqual(["Empty draft"]);
  });
});

describe("who can see it", () => {
  it("is for organisers, and each sees only their own numbers", async () => {
    const mine = await setup();
    const other = await setup();
    const buyer = await createUser("USER");
    await buyAndPay(buyer, other.ticket.id, 3);

    expect((await dashboard(mine.seller.user)).body.data.week.tickets.value).toBe(0);
    expect((await dashboard(other.seller.user)).body.data.week.tickets.value).toBe(3);
    expect((await dashboard(buyer)).status).toBe(403);
    expect((await api().get("/api/v1/sellers/dashboard")).status).toBe(401);
  });
});
// ==========================================
// END OF FILE: backend/tests/dashboard.test.ts
// ==========================================