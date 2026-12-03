// ==========================================
// FILE: backend/tests/refunds.test.ts
// PURPOSE: Buyer refunds: instant when the organiser allows it, requests the organiser decides, and every case where a refund must not happen.
// ==========================================
import { beforeEach, describe, expect, it } from "vitest";
import { prisma } from "../src/config/database";
import { api, authHeader, createSeller, createUser, resetDb, setupPaidOrder } from "./helpers";

beforeEach(resetDb);

type Person = { id: string; email: string; role: "USER" | "SELLER" | "ADMIN" };

const DAY = 24 * 60 * 60 * 1000;

// A buyer with a paid order of 2 tickets, and the event's owner. The event starts in 10 days.
async function setup(selfRefundHours: number | null = null) {
  const paid = await setupPaidOrder({ quantity: 2, stock: 10 });
  const tickets = await prisma.ticket.findMany({
    where: { userId: paid.buyer.id },
    include: { event: { include: { seller: { include: { user: true } } } } },
  });
  const event = tickets[0].event;
  await prisma.event.update({
    where: { id: event.id },
    data: { startsAt: new Date(Date.now() + 10 * DAY), endsAt: new Date(Date.now() + 11 * DAY), selfRefundHours },
  });
  const owner = { id: event.seller.user.id, email: event.seller.user.email, role: event.seller.user.role } as Person;
  return { buyer: paid.buyer, order: paid.order, tickets, event, owner };
}

const options = (who: Person, orderId: string) => api().get(`/api/v1/refunds/orders/${orderId}`).set(authHeader(who));
const ask = (who: Person, orderId: string, reason?: string) =>
  api().post(`/api/v1/refunds/orders/${orderId}/request`).set(authHeader(who)).send({ reason });
const decide = (who: Person, requestId: string, decision: "APPROVE" | "DECLINE", note?: string) =>
  api().post(`/api/v1/refunds/requests/${requestId}/decision`).set(authHeader(who)).send({ decision, note });

describe("when the organiser allows refunds", () => {
  it("refunds the order straight away: tickets cancelled, order marked refunded", async () => {
    const { buyer, order, tickets } = await setup(48);

    expect((await options(buyer, order.id)).body.data.verdict.mode).toBe("AUTOMATIC");

    const res = await ask(buyer, order.id);
    expect(res.status).toBe(200);
    expect(res.body.data.mode).toBe("REFUNDED");

    expect((await prisma.order.findUniqueOrThrow({ where: { id: order.id } })).status).toBe("REFUNDED");
    const after = await prisma.ticket.findMany({ where: { id: { in: tickets.map((t) => t.id) } } });
    expect(after.every((t) => t.status === "VOID")).toBe(true);
  });

  it("cannot be done twice", async () => {
    const { buyer, order } = await setup(48);

    expect((await ask(buyer, order.id)).status).toBe(200);
    expect((await ask(buyer, order.id)).status).toBe(400);
  });

  it("closes when the deadline passes, and the buyer can still ask the organiser", async () => {
    const { buyer, order, event } = await setup(48);
    await prisma.event.update({ where: { id: event.id }, data: { startsAt: new Date(Date.now() + 5 * 60 * 60 * 1000) } }); // starts in 5 hours

    expect((await options(buyer, order.id)).body.data.verdict.mode).toBe("REQUEST");
    expect((await ask(buyer, order.id, "I am ill")).body.data.mode).toBe("REQUESTED");
  });
});

describe("when the organiser has not allowed refunds (the public policy)", () => {
  it("lets the buyer ask, needs a reason, and allows only one open request", async () => {
    const { buyer, order } = await setup(null);

    expect((await options(buyer, order.id)).body.data.verdict.mode).toBe("REQUEST");

    expect((await ask(buyer, order.id)).status).toBe(400); // no reason
    expect((await ask(buyer, order.id, "hi")).status).toBe(400); // too short

    const first = await ask(buyer, order.id, "I can no longer travel that weekend");
    expect(first.status).toBe(201);
    expect(first.body.data.mode).toBe("REQUESTED");

    expect((await ask(buyer, order.id, "asking again")).status).toBe(409);
    expect((await prisma.order.findUniqueOrThrow({ where: { id: order.id } })).status).toBe("PAID"); // nothing happens until the organiser decides
  });

  it("refunds when the organiser approves", async () => {
    const { buyer, order, owner, tickets } = await setup(null);
    const requested = await ask(buyer, order.id, "I can no longer travel");

    const res = await decide(owner, requested.body.data.requestId, "APPROVE", "No problem");
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe("APPROVED");

    expect((await prisma.order.findUniqueOrThrow({ where: { id: order.id } })).status).toBe("REFUNDED");
    const after = await prisma.ticket.findMany({ where: { id: { in: tickets.map((t) => t.id) } } });
    expect(after.every((t) => t.status === "VOID")).toBe(true);
    expect((await prisma.refundRequest.findUniqueOrThrow({ where: { id: requested.body.data.requestId } })).status).toBe("APPROVED");
  });

  it("keeps the tickets valid when the organiser declines, and lets the buyer see why", async () => {
    const { buyer, order, owner } = await setup(null);
    const requested = await ask(buyer, order.id, "Changed my mind");

    expect((await decide(owner, requested.body.data.requestId, "DECLINE", "Sorry, sales are final")).status).toBe(200);

    expect((await prisma.order.findUniqueOrThrow({ where: { id: order.id } })).status).toBe("PAID");
    const seen = (await options(buyer, order.id)).body.data.request;
    expect(seen).toMatchObject({ status: "DECLINED", decisionNote: "Sorry, sales are final" });

    // After a decline the buyer may ask again.
    expect((await ask(buyer, order.id, "Please reconsider, I have a medical letter")).status).toBe(201);
  });

  it("lets the buyer withdraw an open request", async () => {
    const { buyer, order } = await setup(null);
    const requested = await ask(buyer, order.id, "Changed my mind");

    expect((await api().delete(`/api/v1/refunds/requests/${requested.body.data.requestId}`).set(authHeader(buyer))).status).toBe(200);
    expect((await prisma.refundRequest.findUniqueOrThrow({ where: { id: requested.body.data.requestId } })).status).toBe("CANCELLED");
  });

  it("does not refund if a ticket was used before the organiser approved", async () => {
    const { buyer, order, owner, tickets } = await setup(null);
    const requested = await ask(buyer, order.id, "I can no longer travel");
    await prisma.ticket.update({ where: { id: tickets[0].id }, data: { status: "USED", usedAt: new Date() } });

    const res = await decide(owner, requested.body.data.requestId, "APPROVE");
    expect(res.status).toBe(409);
    expect((await prisma.order.findUniqueOrThrow({ where: { id: order.id } })).status).toBe("PAID");
    expect((await prisma.refundRequest.findUniqueOrThrow({ where: { id: requested.body.data.requestId } })).status).toBe("PENDING"); // still open for the organiser to decline
  });
});

describe("when a refund must not happen", () => {
  it("refuses used tickets, tickets given to someone else, and events that started", async () => {
    const used = await setup(48);
    await prisma.ticket.update({ where: { id: used.tickets[0].id }, data: { status: "USED", usedAt: new Date() } });
    expect((await ask(used.buyer, used.order.id)).status).toBe(400);

    const given = await setup(48);
    const other = await createUser("USER");
    await prisma.ticket.update({ where: { id: given.tickets[0].id }, data: { userId: other.id } });
    expect((await ask(given.buyer, given.order.id)).status).toBe(400);

    const started = await setup(48);
    await prisma.event.update({ where: { id: started.event.id }, data: { startsAt: new Date(Date.now() - 60 * 60 * 1000) } });
    expect((await ask(started.buyer, started.order.id)).status).toBe(400);
  });

  it("does not refund a resale purchase", async () => {
    const { buyer, order } = await setup(48);
    await prisma.order.update({ where: { id: order.id }, data: { isResale: true } });

    expect((await ask(buyer, order.id)).status).toBe(400);
  });

  it("keeps other people's orders private", async () => {
    const { order } = await setup(48);
    const stranger = await createUser("USER");

    expect((await options(stranger, order.id)).status).toBe(404);
    expect((await ask(stranger, order.id)).status).toBe(404);
    expect((await prisma.order.findUniqueOrThrow({ where: { id: order.id } })).status).toBe("PAID");
  });
});

describe("the organiser's controls", () => {
  it("lets only the event's own organiser change the setting and decide requests", async () => {
    const { buyer, order, event, owner } = await setup(null);
    const otherSeller = await createSeller();
    const url = `/api/v1/refunds/events/${event.id}/settings`;

    expect((await api().put(url).set(authHeader(otherSeller.user)).send({ selfRefundHours: 24 })).status).toBe(403);

    const ok = await api().put(url).set(authHeader(owner)).send({ selfRefundHours: 24 });
    expect(ok.status).toBe(200);
    expect(ok.body.data.selfRefundHours).toBe(24);
    expect((await api().put(url).set(authHeader(owner)).send({ selfRefundHours: 5000 })).status).toBe(400);
    expect((await api().put(url).set(authHeader(owner)).send({ selfRefundHours: null })).body.data.selfRefundHours).toBeNull();

    const requested = await ask(buyer, order.id, "I can no longer travel");
    expect((await decide(otherSeller.user, requested.body.data.requestId, "APPROVE")).status).toBe(403);
    expect((await decide(buyer, requested.body.data.requestId, "APPROVE")).status).toBe(403);
  });

  it("shows the organiser the requests, open ones first", async () => {
    const { buyer, order, event, owner } = await setup(null);
    await ask(buyer, order.id, "I can no longer travel");

    const res = await api().get(`/api/v1/refunds/events/${event.id}`).set(authHeader(owner));
    expect(res.status).toBe(200);
    expect(res.body.data.requests).toHaveLength(1);
    expect(res.body.data.requests[0]).toMatchObject({ status: "PENDING", user: { email: buyer.email } });
  });
});
// ==========================================
// END OF FILE: backend/tests/refunds.test.ts
// ==========================================