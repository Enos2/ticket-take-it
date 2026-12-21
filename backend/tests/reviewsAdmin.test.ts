// ==========================================
// FILE: backend/tests/reviewsAdmin.test.ts
// PURPOSE: The admin's list of all reviews: filters, search, hiding from the list, and who may look.
// ==========================================
import { beforeEach, describe, expect, it } from "vitest";
import { prisma } from "../src/config/database";
import { api, authHeader, createEventWithTicket, createSeller, createUser, resetDb } from "./helpers";

beforeEach(resetDb);

async function review(eventId: string, rating: number, comment: string | null, hidden = false, name = "Reviewer") {
  const user = await createUser("USER");
  await prisma.user.update({ where: { id: user.id }, data: { fullName: name } });
  return await prisma.eventReview.create({ data: { eventId, userId: user.id, rating, comment, hidden } });
}

async function setup() {
  const seller = await createSeller();
  const { event } = await createEventWithTicket({ sellerProfileId: seller.profile.id, quantity: 10, priceCents: 0 });
  await prisma.event.update({ where: { id: event.id }, data: { title: "Jazz Night" } });
  const admin = await createUser("ADMIN");
  return { event, admin };
}

const list = (admin: { id: string; email: string; role: "USER" | "SELLER" | "ADMIN" }, query = "") =>
  api().get(`/api/v1/admin/reviews${query}`).set(authHeader(admin));

describe("admin list of reviews", () => {
  it("lists every review, newest first, with the event and the author", async () => {
    const { event, admin } = await setup();
    await review(event.id, 5, "Loved it", false, "Amina Wanjiru");
    await review(event.id, 1, "Terrible", false, "Juma Otieno");

    const res = await list(admin);
    expect(res.status).toBe(200);
    expect(res.headers["cache-control"]).toContain("no-store");
    expect(res.body.meta.total).toBe(2);
    expect(res.body.data[0]).toMatchObject({ rating: 1, comment: "Terrible", event: { title: "Jazz Night" }, user: { fullName: "Juma Otieno" } });
    expect(res.body.data[0].user.email).toContain("@");
  });

  it("filters by hidden or visible, and by the highest rating", async () => {
    const { event, admin } = await setup();
    await review(event.id, 5, "Great", false);
    await review(event.id, 2, "Poor", false);
    await review(event.id, 1, "Rude", true);

    expect((await list(admin, "?status=hidden")).body.meta.total).toBe(1);
    expect((await list(admin, "?status=visible")).body.meta.total).toBe(2);
    expect((await list(admin, "?maxRating=2")).body.meta.total).toBe(2);
    expect((await list(admin, "?status=visible&maxRating=2")).body.data[0].comment).toBe("Poor");
  });

  it("searches the comment, the event title and the author", async () => {
    const { event, admin } = await setup();
    await review(event.id, 4, "The sound was brilliant", false, "Wanjiku");
    await review(event.id, 3, "Fine", false, "Kamau");

    expect((await list(admin, "?q=brilliant")).body.meta.total).toBe(1);
    expect((await list(admin, "?q=wanjiku")).body.data[0].comment).toBe("The sound was brilliant");
    expect((await list(admin, "?q=jazz")).body.meta.total).toBe(2);
    expect((await list(admin, "?q=nothing-matches")).body.meta.total).toBe(0);
  });

  it("pages the results", async () => {
    const { event, admin } = await setup();
    for (let i = 0; i < 3; i++) await review(event.id, 5, `Review ${i}`);
    const res = await list(admin, "?limit=2&page=2");
    expect(res.body.data).toHaveLength(1);
    expect(res.body.meta).toMatchObject({ total: 3, page: 2, limit: 2 });
  });

  it("shows a hidden review as hidden after an admin hides it", async () => {
    const { event, admin } = await setup();
    const r = await review(event.id, 1, "Spam link", false);
    const hide = await api().patch(`/api/v1/events/${event.id}/reviews/${r.id}`).set(authHeader(admin)).send({ hidden: true });
    expect(hide.status).toBe(200);
    expect((await list(admin, "?status=hidden")).body.data[0].id).toBe(r.id);
  });

  it("is for admins only", async () => {
    const { event } = await setup();
    await review(event.id, 5, "Nice");
    const seller = await createSeller();
    const buyer = await createUser("USER");

    expect((await list(seller.user)).status).toBe(403);
    expect((await list(buyer)).status).toBe(403);
    expect((await api().get("/api/v1/admin/reviews")).status).toBe(401);
  });

  it("refuses a rating filter outside 1 to 5", async () => {
    const { admin } = await setup();
    expect((await list(admin, "?maxRating=9")).status).toBe(400);
  });
});
// ==========================================
// END OF FILE: backend/tests/reviewsAdmin.test.ts
// ==========================================