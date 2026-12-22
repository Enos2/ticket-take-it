// ==========================================
// FILE: backend/src/modules/sellers/dashboard.service.ts
// PURPOSE: The organiser's overview: this week against last week, the next events, and what needs their attention.
// ==========================================
import { Prisma } from "@prisma/client";
import { prisma } from "../../config/database";
import { ApiError } from "../../utils/ApiError";
import { mainCurrency } from "../analytics/analytics.rules";
import { trendOf, weekWindows } from "./dashboard.rules";

const n = (value: bigint | number | null) => Number(value ?? 0);
const LIVE = ["PUBLISHED", "SOLD_OUT"] as const;

export async function sellerDashboard(userId: string, now: Date = new Date()) {
  const seller = await prisma.sellerProfile.findUnique({ where: { userId }, select: { id: true } });
  if (!seller) throw ApiError.forbidden("Only organisers have a dashboard");
  const sellerId = seller.id;
  const { thisWeekStart, lastWeekStart } = weekWindows(now);

  // Money is added up in the currency most of the organiser's tickets use, so currencies are never mixed.
  const currencyRows = await prisma.ticketType.groupBy({ by: ["currency"], where: { event: { sellerId } }, _sum: { quantity: true } });
  const currency = mainCurrency(currencyRows.map((r) => ({ currency: r.currency, quantity: r._sum.quantity ?? 0 })));

  const [weeks, upcoming, activeEvents, refundGroups, waitlistGroups, needsChanges, emptyDrafts] = await Promise.all([
    prisma.$queryRaw<{ tickets_now: number; revenue_now: bigint; orders_now: number; tickets_before: number; revenue_before: bigint; orders_before: number }[]>(Prisma.sql`
      SELECT
        COALESCE(SUM(oi."quantity") FILTER (WHERE o."paidAt" >= ${thisWeekStart}), 0)::int AS tickets_now,
        COALESCE(SUM(oi."subtotalCents") FILTER (WHERE o."paidAt" >= ${thisWeekStart}), 0)::bigint AS revenue_now,
        COUNT(DISTINCT o."id") FILTER (WHERE o."paidAt" >= ${thisWeekStart})::int AS orders_now,
        COALESCE(SUM(oi."quantity") FILTER (WHERE o."paidAt" < ${thisWeekStart}), 0)::int AS tickets_before,
        COALESCE(SUM(oi."subtotalCents") FILTER (WHERE o."paidAt" < ${thisWeekStart}), 0)::bigint AS revenue_before,
        COUNT(DISTINCT o."id") FILTER (WHERE o."paidAt" < ${thisWeekStart})::int AS orders_before
      FROM "OrderItem" oi
      JOIN "Order" o ON o."id" = oi."orderId"
      JOIN "TicketType" t ON t."id" = oi."ticketTypeId"
      JOIN "Event" e ON e."id" = t."eventId"
      WHERE e."sellerId" = ${sellerId} AND t."currency" = ${currency}
        AND o."status" = 'PAID' AND o."isComp" = false AND o."paidAt" >= ${lastWeekStart}`),

    prisma.event.findMany({
      where: { sellerId, status: { in: [...LIVE] }, endsAt: { gte: now } },
      orderBy: { startsAt: "asc" },
      take: 3,
      select: {
        id: true,
        title: true,
        startsAt: true,
        venue: true,
        city: true,
        status: true,
        ticketTypes: { select: { quantity: true, sold: true } },
      },
    }),

    prisma.event.count({ where: { sellerId, status: { in: [...LIVE] }, endsAt: { gte: now } } }),

    prisma.refundRequest.groupBy({ by: ["eventId"], where: { status: "PENDING", event: { sellerId } }, _count: { _all: true } }),
    prisma.waitlistEntry.groupBy({
      by: ["eventId"],
      where: { status: { in: ["WAITING", "NOTIFIED"] }, event: { sellerId, endsAt: { gte: now } } },
      _count: { _all: true },
    }),

    prisma.event.findMany({
      where: { sellerId, status: { in: ["REJECTED", "TAKEN_DOWN"] } },
      orderBy: { updatedAt: "desc" },
      take: 5,
      select: { id: true, title: true, status: true },
    }),
    prisma.event.findMany({
      where: { sellerId, status: "DRAFT", ticketTypes: { none: {} } },
      orderBy: { updatedAt: "desc" },
      take: 5,
      select: { id: true, title: true },
    }),
  ]);

  // Titles for the events named in the groups above, fetched once.
  const groupedIds = [...new Set([...refundGroups.map((g) => g.eventId), ...waitlistGroups.map((g) => g.eventId)])];
  const titles = new Map(
    (await prisma.event.findMany({ where: { id: { in: groupedIds } }, select: { id: true, title: true } })).map((e) => [e.id, e.title])
  );
  const named = (groups: { eventId: string; _count: { _all: number } }[]) =>
    groups
      .map((g) => ({ id: g.eventId, title: titles.get(g.eventId) ?? "An event", count: g._count._all }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

  const w = weeks[0];
  const ticketsNow = n(w?.tickets_now);
  const revenueNow = n(w?.revenue_now);
  const ordersNow = n(w?.orders_now);

  return {
    currency,
    week: {
      tickets: { value: ticketsNow, trend: trendOf(ticketsNow, n(w?.tickets_before)) },
      revenueCents: { value: revenueNow, trend: trendOf(revenueNow, n(w?.revenue_before)) },
      orders: { value: ordersNow, trend: trendOf(ordersNow, n(w?.orders_before)) },
    },
    activeEvents,
    upcoming: upcoming.map((e) => {
      const capacity = e.ticketTypes.reduce((sum, t) => sum + t.quantity, 0);
      const taken = e.ticketTypes.reduce((sum, t) => sum + t.sold, 0);
      return { id: e.id, title: e.title, startsAt: e.startsAt, venue: e.venue, city: e.city, status: e.status, capacity, taken };
    }),
    attention: {
      refunds: { total: refundGroups.reduce((sum, g) => sum + g._count._all, 0), events: named(refundGroups) },
      waitlist: { total: waitlistGroups.reduce((sum, g) => sum + g._count._all, 0), events: named(waitlistGroups) },
      needsChanges,
      emptyDrafts,
    },
  };
}
// ==========================================
// END OF FILE: backend/src/modules/sellers/dashboard.service.ts
// ==========================================