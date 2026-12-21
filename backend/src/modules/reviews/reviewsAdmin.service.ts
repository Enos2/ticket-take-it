// ==========================================
// FILE: backend/src/modules/reviews/reviewsAdmin.service.ts
// PURPOSE: The admin's view of every review on the site, so a bad one can be found and hidden.
// ==========================================
import { Prisma } from "@prisma/client";
import { prisma } from "../../config/database";
import { Pagination, skipTake } from "../../utils/pagination";

export interface ReviewFilters {
  status?: "visible" | "hidden";
  maxRating?: number; // for example 2 shows only 1 and 2 star reviews
  q?: string; // matches the comment, the event title and the author's name or email
}

export async function listAllReviews(pagination: Pagination, filters: ReviewFilters) {
  const where: Prisma.EventReviewWhereInput = {
    ...(filters.status === "visible" && { hidden: false }),
    ...(filters.status === "hidden" && { hidden: true }),
    ...(filters.maxRating !== undefined && { rating: { lte: filters.maxRating } }),
    ...(filters.q && {
      OR: [
        { comment: { contains: filters.q, mode: "insensitive" } },
        { event: { title: { contains: filters.q, mode: "insensitive" } } },
        { user: { fullName: { contains: filters.q, mode: "insensitive" } } },
        { user: { email: { contains: filters.q, mode: "insensitive" } } },
      ],
    }),
  };

  const [items, total] = await Promise.all([
    prisma.eventReview.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      ...skipTake(pagination),
      select: {
        id: true,
        rating: true,
        comment: true,
        hidden: true,
        createdAt: true,
        event: { select: { id: true, title: true, slug: true } },
        user: { select: { fullName: true, email: true } },
      },
    }),
    prisma.eventReview.count({ where }),
  ]);

  return { items, total, page: pagination.page, limit: pagination.limit };
}
// ==========================================
// END OF FILE: backend/src/modules/reviews/reviewsAdmin.service.ts
// ==========================================