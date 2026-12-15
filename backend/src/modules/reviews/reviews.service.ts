// ==========================================
// FILE: backend/src/modules/reviews/reviews.service.ts
// PURPOSE: Event reviews: only people who were checked in can review, one review each, an admin can hide one, and organisers get an overall rating.
// ==========================================
import { Prisma } from "@prisma/client";
import { ApiError } from "../../utils/ApiError";
import { prisma } from "../../config/database";
import { Pagination, skipTake } from "../../utils/pagination";
import { displayName, summarise } from "./reviews.rules";
import { SaveReviewInput } from "./reviews.schema";

const REVIEWABLE_STATUSES = ["PUBLISHED", "SOLD_OUT", "COMPLETED"] as const;

async function publicEvent(eventId: string) {
  const event = await prisma.event.findFirst({
    where: { id: eventId, status: { in: [...REVIEWABLE_STATUSES] } },
    select: { id: true },
  });
  if (!event) throw ApiError.notFound("Event not found");
  return event;
}

// Only a ticket that was scanned at the door counts as having attended.
async function attended(userId: string, eventId: string): Promise<boolean> {
  const ticket = await prisma.ticket.findFirst({ where: { userId, eventId, status: "USED" }, select: { id: true } });
  return ticket !== null;
}

export async function ratingSummary(eventId: string) {
  const rows = await prisma.eventReview.groupBy({
    by: ["rating"],
    where: { eventId, hidden: false },
    _count: { _all: true },
  });
  return summarise(rows.map((r) => ({ rating: r.rating, count: r._count._all })));
}

// The public list, newest first, with the rating summary.
export async function listReviews(eventId: string, pagination: Pagination) {
  await publicEvent(eventId);

  const where = { eventId, hidden: false };
  const [rows, total, summary] = await Promise.all([
    prisma.eventReview.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      ...skipTake(pagination),
      select: { id: true, rating: true, comment: true, createdAt: true, updatedAt: true, user: { select: { fullName: true } } },
    }),
    prisma.eventReview.count({ where }),
    ratingSummary(eventId),
  ]);

  return {
    summary,
    items: rows.map((r) => ({
      id: r.id,
      rating: r.rating,
      comment: r.comment,
      author: displayName(r.user.fullName),
      createdAt: r.createdAt,
      edited: r.updatedAt.getTime() - r.createdAt.getTime() > 1000,
    })),
    total,
    page: pagination.page,
    limit: pagination.limit,
  };
}

// Whether this person may review, and their review if they wrote one.
export async function myReview(userId: string, eventId: string) {
  await publicEvent(eventId);
  const [canReview, review] = await Promise.all([
    attended(userId, eventId),
    prisma.eventReview.findUnique({
      where: { eventId_userId: { eventId, userId } },
      select: { id: true, rating: true, comment: true, hidden: true, createdAt: true },
    }),
  ]);
  return { canReview, review };
}

// Writes the review, or replaces the one they already wrote.
export async function saveReview(userId: string, eventId: string, input: SaveReviewInput) {
  await publicEvent(eventId);
  if (!(await attended(userId, eventId))) {
    throw ApiError.forbidden("Only people who were checked in at the event can review it");
  }

  const comment = input.comment ?? null;
  return await prisma.eventReview.upsert({
    where: { eventId_userId: { eventId, userId } },
    create: { eventId, userId, rating: input.rating, comment },
    update: { rating: input.rating, comment },
    select: { id: true, rating: true, comment: true, hidden: true, createdAt: true },
  });
}

export async function deleteMyReview(userId: string, eventId: string) {
  const removed = await prisma.eventReview.deleteMany({ where: { eventId, userId } });
  if (removed.count === 0) throw ApiError.notFound("You have not reviewed this event");
}

// Admin: take a review down, or put it back. A hidden review no longer shows or counts.
export async function setReviewHidden(eventId: string, reviewId: string, hidden: boolean) {
  const changed = await prisma.eventReview.updateMany({ where: { id: reviewId, eventId }, data: { hidden } });
  if (changed.count === 0) throw ApiError.notFound("Review not found");
}

// ---------------------------------------------------------------- organiser ratings

export interface SellerRating {
  average: number; // one decimal
  count: number;
}

// The average rating across every event an organiser has run. Event lists only hold upcoming events, which have no reviews yet,
// so the organiser's rating is what tells a buyer how past events went.
export async function sellerRatings(sellerIds: string[]): Promise<Map<string, SellerRating>> {
  const ids = [...new Set(sellerIds)];
  const result = new Map<string, SellerRating>();
  if (ids.length === 0) return result;

  const rows = await prisma.$queryRaw<{ sellerId: string; average: number; count: bigint }[]>(Prisma.sql`
    SELECT e."sellerId" AS "sellerId", AVG(r."rating")::float AS "average", COUNT(*) AS "count"
    FROM "EventReview" r
    JOIN "Event" e ON e."id" = r."eventId"
    WHERE r."hidden" = false AND e."sellerId" IN (${Prisma.join(ids)})
    GROUP BY e."sellerId"`);

  for (const row of rows) {
    result.set(row.sellerId, { average: Math.round(row.average * 10) / 10, count: Number(row.count) });
  }
  return result;
}

// Adds `sellerRating` (or null when the organiser has no reviews yet) to each event.
export async function withSellerRatings<T extends { sellerId: string }>(events: T[]): Promise<(T & { sellerRating: SellerRating | null })[]> {
  const ratings = await sellerRatings(events.map((e) => e.sellerId));
  return events.map((e) => ({ ...e, sellerRating: ratings.get(e.sellerId) ?? null }));
}
// ==========================================
// END OF FILE: backend/src/modules/reviews/reviews.service.ts
// ==========================================