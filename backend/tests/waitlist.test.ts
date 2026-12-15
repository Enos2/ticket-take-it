// ==========================================
// FILE: backend/tests/waitlist.test.ts
// PURPOSE: Waitlist: joining a sold-out event, place in line, telling people in order without over-notifying, notice expiry, and buying.
// ==========================================
import { beforeEach, describe, expect, it } from "vitest";
import { prisma } from "../src/config/database";
import { cancelOrder } from "../src/modules/orders/orders.service";
import { planNotifications } from "../src/modules/waitlist/waitlist.rules";
import { notifyWaitlists } from "../src/modules/waitlist/waitlist.service";
import { api, authHeader, createEventWithTicket, createSeller, createUser, placeOrder, resetDb } from "./helpers";

beforeEach(resetDb);

type Person = { id: string; email: string; role: "USER" | "SELLER" | "ADMIN" };

// A published event whose only ticket has been bought by `holder`, so it is sold out.
async function soldOutEvent(quantity = 1) {
  const seller = await createSeller();
  const { event, ticket } = await createEventWithTicket({ sellerProfileId: seller.profile.id, quantity });
  const holder = await createUser("USER");
  const order = await placeOrder(holder, [{ ticketTypeId: ticket.id, quantity }]);
  expect(order.status).toBe(201);
  expect((await prisma.event.findUniqueOrThrow({ where: { id: event.id } })).status).toBe("SOLD_OUT");
  return { seller, event, ticket, holder, orderId: order.body.data.id as string };
}

const join = (user: Person, eventId: string, quantity?: number) =>
  api().post(`/api/v1/events/${eventId}/waitlist`).set(authHeader(user)).send(quantity ? { quantity } : {});

const statusOf = async (id: string) => (await prisma.waitlistEntry.findUniqueOrThrow({ where: { id } })).status;

describe("waitlist rule", () => {
  it("tells people in order, never more than the room, and skips a request that is too big", () => {
    const line = [
      { id: "a", quantity: 3 },
      { id: "b", quantity: 1 },
      { id: "c", quantity: 1 },
    ];
    expect(planNotifications(line, 2)).toEqual(["b", "c"]);
    expect(planNotifications(line, 4)).toEqual(["a", "b"]);
    expect(planNotifications(line, 0)).toEqual([]);
  });
});

describe("joining the waitlist", () => {
  it("lets a buyer join a sold-out event and shows their place in line", async () => {
    const { event } = await soldOutEvent();
    const [a, b] = await Promise.all([createUser("USER"), createUser("USER")]);

    expect((await join(a, event.id, 2)).status).toBe(201);
    expect((await join(b, event.id)).status).toBe(201);

    const mine = await api().get(`/api/v1/events/${event.id}/waitlist/mine`).set(authHeader(b));
    expect(mine.body.data.position).toBe(2);
    expect(mine.body.data.quantity).toBe(1);
  });

  it("refuses to join while tickets are still on sale", async () => {
    const seller = await createSeller();
    const { event } = await createEventWithTicket({ sellerProfileId: seller.profile.id, quantity: 5 });
    const buyer = await createUser("USER");
    expect((await join(buyer, event.id)).status).toBe(400);
  });

  it("refuses a second place in line for the same event", async () => {
    const { event } = await soldOutEvent();
    const buyer = await createUser("USER");
    expect((await join(buyer, event.id)).status).toBe(201);
    expect((await join(buyer, event.id)).status).toBe(409);
  });

  it("lets a person leave, and they can join again later", async () => {
    const { event } = await soldOutEvent();
    const buyer = await createUser("USER");
    const entry = (await join(buyer, event.id)).body.data;

    expect((await api().delete(`/api/v1/events/${event.id}/waitlist/${entry.id}`).set(authHeader(buyer))).status).toBe(200);
    expect(await statusOf(entry.id)).toBe("CANCELLED");
    expect((await join(buyer, event.id)).status).toBe(201);
  });

  it("does not let one person remove another's place", async () => {
    const { event } = await soldOutEvent();
    const [a, b] = await Promise.all([createUser("USER"), createUser("USER")]);
    const entry = (await join(a, event.id)).body.data;
    expect((await api().delete(`/api/v1/events/${event.id}/waitlist/${entry.id}`).set(authHeader(b))).status).toBe(404);
    expect(await statusOf(entry.id)).toBe("WAITING");
  });
});

describe("telling the waitlist", () => {
  it("tells only as many people as there are tickets, in the order they joined", async () => {
    const { event, holder, orderId } = await soldOutEvent();
    const [a, b] = await Promise.all([createUser("USER"), createUser("USER")]);
    const first = (await join(a, event.id)).body.data;
    const second = (await join(b, event.id)).body.data;

    expect(await notifyWaitlists()).toBe(0); // still sold out

    await cancelOrder(holder.id, orderId); // one ticket comes back
    expect(await notifyWaitlists()).toBe(1);
    expect(await statusOf(first.id)).toBe("NOTIFIED");
    expect(await statusOf(second.id)).toBe("WAITING");

    expect(await notifyWaitlists()).toBe(0); // the one ticket is already spoken for
  });

  it("moves to the next person when a notice runs out", async () => {
    const { event, holder, orderId } = await soldOutEvent();
    const [a, b] = await Promise.all([createUser("USER"), createUser("USER")]);
    const first = (await join(a, event.id)).body.data;
    const second = (await join(b, event.id)).body.data;

    await cancelOrder(holder.id, orderId);
    await notifyWaitlists();
    await prisma.waitlistEntry.update({ where: { id: first.id }, data: { expiresAt: new Date(Date.now() - 1000) } });

    expect(await notifyWaitlists()).toBe(1);
    expect(await statusOf(first.id)).toBe("EXPIRED");
    expect(await statusOf(second.id)).toBe("NOTIFIED");
  });

  it("marks a person as having bought when they order tickets", async () => {
    const { event, ticket, holder, orderId } = await soldOutEvent();
    const buyer = await createUser("USER");
    const entry = (await join(buyer, event.id)).body.data;

    await cancelOrder(holder.id, orderId);
    await notifyWaitlists();
    expect((await placeOrder(buyer, [{ ticketTypeId: ticket.id, quantity: 1 }])).status).toBe(201);
    expect(await statusOf(entry.id)).toBe("PURCHASED");
  });

  it("closes the waitlist of an event that has ended", async () => {
    const { event } = await soldOutEvent();
    const buyer = await createUser("USER");
    const entry = (await join(buyer, event.id)).body.data;

    await prisma.event.update({ where: { id: event.id }, data: { endsAt: new Date(Date.now() - 1000) } });
    await notifyWaitlists();
    expect(await statusOf(entry.id)).toBe("EXPIRED");
  });
});

describe("the organiser's view", () => {
  it("shows how many people and tickets are waiting, without contact details", async () => {
    const { seller, event } = await soldOutEvent();
    const [a, b] = await Promise.all([createUser("USER"), createUser("USER")]);
    await join(a, event.id, 3);
    await join(b, event.id, 2);

    const res = await api().get(`/api/v1/events/${event.id}/waitlist`).set(authHeader(seller.user));
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ people: 2, tickets: 5 });
    expect(JSON.stringify(res.body.data)).not.toContain("@");
  });

  it("is closed to buyers and to other organisers", async () => {
    const { event } = await soldOutEvent();
    const buyer = await createUser("USER");
    expect((await api().get(`/api/v1/events/${event.id}/waitlist`).set(authHeader(buyer))).status).toBe(403);

    const other = await createSeller();
    expect((await api().get(`/api/v1/events/${event.id}/waitlist`).set(authHeader(other.user))).status).toBe(403);
  });
});
// ==========================================
// END OF FILE: backend/tests/waitlist.test.ts
// ==========================================