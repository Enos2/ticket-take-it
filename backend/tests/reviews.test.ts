// ==========================================
// FILE: backend/tests/reviews.test.ts
// PURPOSE: Event reviews: only checked-in people can review, one review each, ratings add up, organiser ratings, and an admin can hide one.
// ==========================================
import { beforeEach, describe, expect, it } from "vitest";
import { prisma } from "../src/config/database";
import { displayName, summarise } from "../src/modules/reviews/reviews.rules";
import { api, authHeader, createEventWithTicket, createSeller, createUser, placeOrder, resetDb } from "./helpers";

beforeEach(resetDb);

type Person = { id: string; email: string; role: "USER" | "SELLER" | "ADMIN" };

async function setupEvent() {
  const seller = await createSeller();
  const { event, ticket } = await createEventWithTicket({ sellerProfileId: seller.profile.id, quantity: 20, priceCents: 0 });
  return { event, ticket };
}

// A person who got a ticket. With `checkedIn` the ticket was scanned at the door.
async function guest(eventId: string, ticketTypeId: string, checkedIn: boolean): Promise<Person> {
  const user = await createUser("USER");
  const order = await placeOrder(user, [{ ticketTypeId, quantity: 1 }]);
  expect(order.status).toBe(201);
  if (checkedIn) {
    await prisma.ticket.updateMany({ where: { userId: user.id, eventId }, data: { status: "USED", usedAt: new Date() } });
  }
  return user;
}

const review = (user: Person, eventId: string, body: Record<string, unknown>) =>
  api().put(`/api/v1/events/${eventId}/reviews`).set(authHeader(user)).send(body);

describe("review rules", () => {
  it("shows only a first name and a last initial", () => {
    expect(displayName("Amina Wanjiru")).toBe("Amina W.");
    expect(displayName("  Juma  ")).toBe("Juma");
    expect(displayName("Mary Jane van Dyk")).toBe("Mary D.");
  });

  it("works out the average to one decimal and counts each rating", () => {
    const s = summarise([
      { rating: 5, count: 2 },
      { rating: 4, count: 1 },
    ]);
    expect(s.average).toBe(4.7);
    expect(s.count).toBe(3);
    expect(s.distribution[5]).toBe(2);
    expect(summarise([]).average).toBeNull();
  });
});

describe("writing a review", () => {
  it("lets someone who was checked in review the event, and change their review later", async () => {
    const { event, ticket } = await setupEvent();
    const user = await guest(event.id, ticket.id, true);

    const mine = await api().get(`/api/v1/events/${event.id}/reviews/mine`).set(authHeader(user));
    expect(mine.body.data).toMatchObject({ canReview: true, review: null });

    expect((await review(user, event.id, { rating: 4, comment: "Great night" })).status).toBe(200);
    const changed = await review(user, event.id, { rating: 5 });
    expect(changed.body.data).toMatchObject({ rating: 5, comment: null });
    expect(await prisma.eventReview.count({ where: { eventId: event.id } })).toBe(1);
  });

  it("refuses someone who bought a ticket but was never checked in", async () => {
    const { event, ticket } = await setupEvent();
    const user = await guest(event.id, ticket.id, false);

    const mine = await api().get(`/api/v1/events/${event.id}/reviews/mine`).set(authHeader(user));
    expect(mine.body.data.canReview).toBe(false);
    expect((await review(user, event.id, { rating: 5 })).status).toBe(403);
  });

  it("refuses a rating outside 1 to 5 and a very long comment", async () => {
    const { event, ticket } = await setupEvent();
    const user = await guest(event.id, ticket.id, true);
    expect((await review(user, event.id, { rating: 0 })).status).toBe(400);
    expect((await review(user, event.id, { rating: 6 })).status).toBe(400);
    expect((await review(user, event.id, { rating: 3, comment: "x".repeat(1001) })).status).toBe(400);
  });

  it("requires signing in", async () => {
    const { event } = await setupEvent();
    expect((await api().put(`/api/v1/events/${event.id}/reviews`).send({ rating: 5 })).status).toBe(401);
  });

  it("lets a person delete their own review", async () => {
    const { event, ticket } = await setupEvent();
    const user = await guest(event.id, ticket.id, true);
    await review(user, event.id, { rating: 3 });

    expect((await api().delete(`/api/v1/events/${event.id}/reviews`).set(authHeader(user))).status).toBe(200);
    expect((await api().delete(`/api/v1/events/${event.id}/reviews`).set(authHeader(user))).status).toBe(404);
  });
});

describe("reading reviews", () => {
  it("is public, shows short names, and adds up the ratings", async () => {
    const { event, ticket } = await setupEvent();
    const a = await guest(event.id, ticket.id, true);
    const b = await guest(event.id, ticket.id, true);
    await review(a, event.id, { rating: 5, comment: "Loved it" });
    await review(b, event.id, { rating: 3 });

    const res = await api().get(`/api/v1/events/${event.id}/reviews`);
    expect(res.status).toBe(200);
    expect(res.body.data.summary).toMatchObject({ average: 4, count: 2 });
    expect(res.body.data.total).toBe(2);
    expect(JSON.stringify(res.body.data.items)).not.toContain("@");
  });

  it("does not list reviews of an event that is not public", async () => {
    const { event } = await setupEvent();
    await prisma.event.update({ where: { id: event.id }, data: { status: "DRAFT" } });
    expect((await api().get(`/api/v1/events/${event.id}/reviews`)).status).toBe(404);
  });
});

describe("organiser rating", () => {
  it("adds the organiser's overall rating to the public event list and the event page", async () => {
    const { event, ticket } = await setupEvent();
    const a = await guest(event.id, ticket.id, true);
    const b = await guest(event.id, ticket.id, true);
    await review(a, event.id, { rating: 5 });
    await review(b, event.id, { rating: 3 });

    const list = await api().get("/api/v1/events");
    const listed = list.body.data.find((e: { id: string }) => e.id === event.id);
    expect(listed.sellerRating).toEqual({ average: 4, count: 2 });

    const detail = await api().get(`/api/v1/events/${event.slug}`);
    expect(detail.body.data.sellerRating).toEqual({ average: 4, count: 2 });
  });

  it("is null for an organiser nobody has reviewed, and ignores hidden reviews", async () => {
    const { event, ticket } = await setupEvent();
    const list = await api().get("/api/v1/events");
    expect(list.body.data.find((e: { id: string }) => e.id === event.id).sellerRating).toBeNull();

    const user = await guest(event.id, ticket.id, true);
    const saved = (await review(user, event.id, { rating: 1 })).body.data;
    await prisma.eventReview.update({ where: { id: saved.id }, data: { hidden: true } });
    const after = await api().get("/api/v1/events");
    expect(after.body.data.find((e: { id: string }) => e.id === event.id).sellerRating).toBeNull();
  });
});

describe("moderation", () => {
  it("lets an admin hide a review so it no longer shows or counts, and put it back", async () => {
    const { event, ticket } = await setupEvent();
    const user = await guest(event.id, ticket.id, true);
    const saved = (await review(user, event.id, { rating: 1, comment: "Rude" })).body.data;
    const admin = await createUser("ADMIN");

    const hide = await api().patch(`/api/v1/events/${event.id}/reviews/${saved.id}`).set(authHeader(admin)).send({ hidden: true });
    expect(hide.status).toBe(200);

    const after = await api().get(`/api/v1/events/${event.id}/reviews`);
    expect(after.body.data.summary.count).toBe(0);
    expect(after.body.data.items).toHaveLength(0);

    await api().patch(`/api/v1/events/${event.id}/reviews/${saved.id}`).set(authHeader(admin)).send({ hidden: false });
    expect((await api().get(`/api/v1/events/${event.id}/reviews`)).body.data.summary.count).toBe(1);
  });

  it("keeps moderation to admins", async () => {
    const { event, ticket } = await setupEvent();
    const user = await guest(event.id, ticket.id, true);
    const saved = (await review(user, event.id, { rating: 2 })).body.data;
    const res = await api().patch(`/api/v1/events/${event.id}/reviews/${saved.id}`).set(authHeader(user)).send({ hidden: true });
    expect(res.status).toBe(403);
  });
});
// ==========================================
// END OF FILE: backend/tests/reviews.test.ts
// ==========================================