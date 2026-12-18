// ==========================================
// FILE: backend/tests/analytics.test.ts
// PURPOSE: Sales analytics: only paid sales count, discounts and refunds are handled, days with no sales are filled in, and only the organiser can look.
// ==========================================
import { beforeEach, describe, expect, it } from "vitest";
import { prisma } from "../src/config/database";
import { addDays, fillDays, mainCurrency, nairobiDay, sellThroughPercent } from "../src/modules/analytics/analytics.rules";
import { api, authHeader, createEventWithTicket, createSeller, createUser, payOrder, placeOrder, resetDb } from "./helpers";

beforeEach(resetDb);

type Person = { id: string; email: string; role: "USER" | "SELLER" | "ADMIN" };

async function setup() {
  const seller = await createSeller();
  const { event, ticket } = await createEventWithTicket({ sellerProfileId: seller.profile.id, quantity: 100, priceCents: 10_000 });
  return { seller, event, ticket };
}

// Buys tickets and pays for them.
async function buyAndPay(buyer: Person, ticketTypeId: string, quantity: number, promoCode?: string) {
  const res = await api().post("/api/v1/orders").set(authHeader(buyer)).send({ items: [{ ticketTypeId, quantity }], promoCode });
  expect(res.status).toBe(201);
  if (res.body.data.status !== "PAID") expect((await payOrder(res.body.data)).status).toBe(200);
  return res.body.data as { id: string; totalCents: number };
}

const sales = (user: Person, eventId: string) => api().get(`/api/v1/events/${eventId}/analytics`).set(authHeader(user));

describe("analytics rules", () => {
  it("puts a moment on the right Nairobi day", () => {
    expect(nairobiDay(new Date("2026-12-18T22:30:00Z"))).toBe("2026-12-19");
    expect(nairobiDay(new Date("2026-12-18T20:59:00Z"))).toBe("2026-12-18");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });

  it("fills days with no sales, and limits how far back it goes", () => {
    const rows = [
      { day: "2026-12-10", tickets: 3, revenueCents: 300, orders: 1 },
      { day: "2026-12-13", tickets: 1, revenueCents: 100, orders: 1 },
    ];
    expect(fillDays(rows, "2026-12-15").map((r) => `${r.day}:${r.tickets}`)).toEqual([
      "2026-12-10:3",
      "2026-12-11:0",
      "2026-12-12:0",
      "2026-12-13:1",
      "2026-12-14:0",
      "2026-12-15:0",
    ]);
    expect(fillDays(rows, "2026-12-15", 3).map((r) => r.day)).toEqual(["2026-12-13", "2026-12-14", "2026-12-15"]);
    expect(fillDays([], "2026-12-15")).toEqual([]);
  });

  it("works out sell-through and the main currency", () => {
    expect(sellThroughPercent(1, 3)).toBe(33.3);
    expect(sellThroughPercent(5, 3)).toBe(100);
    expect(sellThroughPercent(1, 0)).toBe(0);
    expect(mainCurrency([{ currency: "KES", quantity: 100 }, { currency: "USD", quantity: 30 }])).toBe("KES");
  });
});

describe("event sales", () => {
  it("adds up paid orders, per day and per ticket type", async () => {
    const { seller, event, ticket } = await setup();
    const [a, b] = await Promise.all([createUser("USER"), createUser("USER")]);
    await buyAndPay(a, ticket.id, 2);
    await buyAndPay(b, ticket.id, 1);

    const res = await sales(seller.user, event.id);
    expect(res.status).toBe(200);
    expect(res.headers["cache-control"]).toContain("no-store");
    expect(res.body.data.summary).toMatchObject({ ticketsSold: 3, revenueCents: 30_000, orders: 2, averageOrderCents: 15_000, capacity: 100 });

    const today = nairobiDay(new Date());
    const day = res.body.data.byDay.find((d: { day: string }) => d.day === today);
    expect(day).toMatchObject({ tickets: 3, revenueCents: 30_000, orders: 2 });
    expect(res.body.data.byTicketType[0]).toMatchObject({ id: ticket.id, tickets: 3, revenueCents: 30_000, quantity: 100 });
  });

  it("does not count an order that was never paid", async () => {
    const { seller, event, ticket } = await setup();
    const buyer = await createUser("USER");
    await placeOrder(buyer, [{ ticketTypeId: ticket.id, quantity: 2 }]); // held, not paid

    const res = await sales(seller.user, event.id);
    expect(res.body.data.summary).toMatchObject({ ticketsSold: 0, revenueCents: 0, orders: 0 });
    expect(res.body.data.byDay).toEqual([]);
  });

  it("counts what the buyer actually paid after a promo code, and reports the discount", async () => {
    const { seller, event, ticket } = await setup();
    await api().post(`/api/v1/events/${event.id}/promos`).set(authHeader(seller.user)).send({ code: "HALF", percentOff: 50 });
    const buyer = await createUser("USER");
    await buyAndPay(buyer, ticket.id, 2, "HALF");

    const res = await sales(seller.user, event.id);
    expect(res.body.data.summary).toMatchObject({ ticketsSold: 2, revenueCents: 10_000, discountCents: 10_000 });
    expect(res.body.data.promos).toEqual([{ code: "HALF", orders: 1, discountCents: 10_000 }]);
  });

  it("leaves refunded orders out of sales and shows them as refunds", async () => {
    const { seller, event, ticket } = await setup();
    const [a, b] = await Promise.all([createUser("USER"), createUser("USER")]);
    await buyAndPay(a, ticket.id, 1);
    const refunded = await buyAndPay(b, ticket.id, 2);
    await prisma.order.update({ where: { id: refunded.id }, data: { status: "REFUNDED", refundedAt: new Date() } });

    const res = await sales(seller.user, event.id);
    expect(res.body.data.summary).toMatchObject({ ticketsSold: 1, revenueCents: 10_000, refundedCents: 20_000, refundedTickets: 2 });
  });

  it("counts free tickets given out by the organiser separately, never as revenue", async () => {
    const { seller, event, ticket } = await setup();
    const guest = await createUser("USER");
    const order = await buyAndPay(guest, ticket.id, 2);
    await prisma.order.update({ where: { id: order.id }, data: { isComp: true } });

    const res = await sales(seller.user, event.id);
    expect(res.body.data.summary).toMatchObject({ ticketsSold: 0, revenueCents: 0, compsIssued: 2 });
  });

  it("counts people who were checked in", async () => {
    const { seller, event, ticket } = await setup();
    const buyer = await createUser("USER");
    await buyAndPay(buyer, ticket.id, 2);
    await prisma.ticket.updateMany({ where: { eventId: event.id }, data: { status: "USED", usedAt: new Date() } });

    const res = await sales(seller.user, event.id);
    expect(res.body.data.summary.checkedIn).toBe(2);
  });

  it("is only for the organiser of the event and admins", async () => {
    const { seller, event } = await setup();
    const other = await createSeller();
    const buyer = await createUser("USER");
    const admin = await createUser("ADMIN");

    expect((await sales(other.user, event.id)).status).toBe(403);
    expect((await sales(buyer, event.id)).status).toBe(403);
    expect((await api().get(`/api/v1/events/${event.id}/analytics`)).status).toBe(401);
    expect((await sales(admin, event.id)).status).toBe(200);
    expect((await sales(seller.user, event.id)).status).toBe(200);
  });
});
// ==========================================
// END OF FILE: backend/tests/analytics.test.ts
// ==========================================