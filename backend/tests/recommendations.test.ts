// ==========================================
// FILE: backend/tests/recommendations.test.ts
// PURPOSE: "Events you might like": taste scoring, what is left out, the organiser cap, and the fallback for people with no history.
// ==========================================
import { beforeEach, describe, expect, it } from "vitest";
import { prisma } from "../src/config/database";
import { buildAffinity, pickDiverse, scoreCandidate } from "../src/modules/recommendations/recommendations.rules";
import { api, authHeader, createEventWithTicket, createSeller, createUser, placeOrder, resetDb } from "./helpers";

beforeEach(resetDb);

type Category = "MUSIC" | "ARTS" | "SPORTS";

// A live event from the given organiser, with a free ticket so tests can "buy" it.
async function makeEvent(sellerProfileId: string, category: Category, city: string) {
  const { event, ticket } = await createEventWithTicket({ sellerProfileId, quantity: 50, priceCents: 0 });
  await prisma.event.update({ where: { id: event.id }, data: { category, city } });
  return { event, ticket };
}

const recommended = (user: { id: string; email: string; role: "USER" | "SELLER" | "ADMIN" }) =>
  api().get("/api/v1/events/recommended").set(authHeader(user));

async function buy(user: { id: string; email: string; role: "USER" | "SELLER" | "ADMIN" }, ticketTypeId: string) {
  const res = await placeOrder(user, [{ ticketTypeId, quantity: 1 }]);
  expect(res.status).toBe(201);
}

describe("scoring", () => {
  const now = new Date("2026-12-18T10:00:00Z");
  const soon = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);
  const base = { id: "e", city: "Nairobi", sellerId: "s1", startsAt: soon, sold: 0 };

  it("ranks the category and city the person likes above something unrelated", () => {
    const affinity = buildAffinity([{ category: "MUSIC", city: "Nairobi", sellerId: "s9", weight: 3 }]);
    const fit = scoreCandidate({ ...base, id: "a", category: "MUSIC" }, affinity, now);
    const other = scoreCandidate({ ...base, id: "b", category: "SPORTS", city: "Mombasa" }, affinity, now);
    expect(fit.score).toBeGreaterThan(other.score);
    expect(fit.fits).toBe(true);
    expect(other.fits).toBe(false);
  });

  it("learns nothing from the category 'other'", () => {
    const affinity = buildAffinity([{ category: "OTHER", city: "Kisumu", sellerId: "s9", weight: 3 }]);
    expect(affinity.categories.size).toBe(0);
  });

  it("limits one organiser to two places", () => {
    const affinity = buildAffinity([{ category: "MUSIC", city: "Nairobi", sellerId: "x", weight: 3 }]);
    const scored = ["a", "b", "c", "d"].map((id) => scoreCandidate({ ...base, id, category: "MUSIC" }, affinity, now));
    expect(pickDiverse(scored, 8)).toHaveLength(2);
  });
});

describe("events you might like", () => {
  it("needs a signed-in person", async () => {
    expect((await api().get("/api/v1/events/recommended")).status).toBe(401);
  });

  it("falls back to popular events for someone with no history", async () => {
    const seller = await createSeller();
    await makeEvent(seller.profile.id, "MUSIC", "Nairobi");
    const user = await createUser("USER");

    const res = await recommended(user);
    expect(res.status).toBe(200);
    expect(res.body.data.reason).toBe("popular");
    expect(res.headers["cache-control"]).toContain("no-store");
  });

  it("recommends events like the ones the person bought, and leaves out the ones they already have", async () => {
    const [a, b, c] = await Promise.all([createSeller(), createSeller(), createSeller()]);
    const owned = await makeEvent(a.profile.id, "MUSIC", "Nairobi");
    const alike = await makeEvent(b.profile.id, "MUSIC", "Nairobi");
    const unrelated = await makeEvent(c.profile.id, "ARTS", "Mombasa");
    const user = await createUser("USER");
    await buy(user, owned.ticket.id);

    const res = await recommended(user);
    const ids = res.body.data.items.map((e: { id: string }) => e.id);
    expect(res.body.data.reason).toBe("personalised");
    expect(ids[0]).toBe(alike.event.id);
    expect(ids).not.toContain(owned.event.id);
    expect(ids).not.toContain(unrelated.event.id); // matches nothing the person showed interest in
  });

  it("learns from favourites too, and does not suggest an event that is already saved", async () => {
    const [a, b] = await Promise.all([createSeller(), createSeller()]);
    const saved = await makeEvent(a.profile.id, "SPORTS", "Eldoret");
    const alike = await makeEvent(b.profile.id, "SPORTS", "Eldoret");
    const user = await createUser("USER");
    await prisma.favorite.create({ data: { userId: user.id, eventId: saved.event.id } });

    const res = await recommended(user);
    const ids = res.body.data.items.map((e: { id: string }) => e.id);
    expect(res.body.data.reason).toBe("personalised");
    expect(ids).toEqual([alike.event.id]);
  });

  it("does not let one organiser fill the list", async () => {
    const [a, busy] = await Promise.all([createSeller(), createSeller()]);
    const owned = await makeEvent(a.profile.id, "MUSIC", "Nairobi");
    for (let i = 0; i < 5; i++) await makeEvent(busy.profile.id, "MUSIC", "Nairobi");
    const user = await createUser("USER");
    await buy(user, owned.ticket.id);

    const res = await recommended(user);
    expect(res.body.data.items).toHaveLength(2);
  });
});
// ==========================================
// END OF FILE: backend/tests/recommendations.test.ts
// ==========================================