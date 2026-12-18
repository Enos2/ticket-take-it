// ==========================================
// FILE: backend/src/modules/analytics/analytics.service.ts
// PURPOSE: Sales numbers for one event: totals, tickets and revenue per day, per ticket type, and promo code use.
// ==========================================
import { Prisma, Role } from "@prisma/client";
import { prisma } from "../../config/database";
import { getManagedEvent } from "../events/event.access";
import { ratingSummary } from "../reviews/reviews.service";
import { DayRow, fillDays, mainCurrency, nairobiDay, sellThroughPercent } from "./analytics.rules";

// Raw SQL returns counts as bigint, which JSON cannot carry, so every number is converted.
const n = (value: bigint | number | null) => Number(value ?? 0);

export async function eventAnalytics(userId: string, role: Role, eventId: string, now: Date = new Date()) {
  const event = await getManagedEvent(userId, role, eventId);

  const types = await prisma.ticketType.findMany({
    where: { eventId },
    orderBy: { createdAt: "asc" },
    select: { id: true, name: true, tier: true, priceCents: true, currency: true, quantity: true },
  });

  const currency = mainCurrency(types);
  const otherCurrencies = [...new Set(types.map((t) => t.currency))].filter((c) => c !== currency);

  // Only paid orders count as sales. Free tickets given out by the organiser are not sales, and an order that was refunded is no longer one.
  const [dayRows, typeRows, promoRows, refundRows, comps, checkedIn, waiting, rating] = await Promise.all([
    prisma.$queryRaw<{ day: string; tickets: number; revenue: bigint; orders: number }[]>(Prisma.sql`
      SELECT to_char((o."paidAt" AT TIME ZONE 'Africa/Nairobi')::date, 'YYYY-MM-DD') AS day,
             COALESCE(SUM(oi."quantity"), 0)::int AS tickets,
             COALESCE(SUM(oi."subtotalCents"), 0)::bigint AS revenue,
             COUNT(DISTINCT o."id")::int AS orders
      FROM "OrderItem" oi
      JOIN "Order" o ON o."id" = oi."orderId"
      JOIN "TicketType" t ON t."id" = oi."ticketTypeId"
      WHERE t."eventId" = ${eventId} AND t."currency" = ${currency}
        AND o."status" = 'PAID' AND o."isComp" = false AND o."paidAt" IS NOT NULL
      GROUP BY 1
      ORDER BY 1`),

    prisma.$queryRaw<{ id: string; tickets: number; revenue: bigint }[]>(Prisma.sql`
      SELECT oi."ticketTypeId" AS id,
             COALESCE(SUM(oi."quantity"), 0)::int AS tickets,
             COALESCE(SUM(oi."subtotalCents"), 0)::bigint AS revenue
      FROM "OrderItem" oi
      JOIN "Order" o ON o."id" = oi."orderId"
      JOIN "TicketType" t ON t."id" = oi."ticketTypeId"
      WHERE t."eventId" = ${eventId} AND o."status" = 'PAID' AND o."isComp" = false
      GROUP BY oi."ticketTypeId"`),

    prisma.$queryRaw<{ code: string; orders: number; discount: bigint }[]>(Prisma.sql`
      SELECT p."code" AS code,
             COUNT(o."id")::int AS orders,
             COALESCE(SUM(o."discountCents"), 0)::bigint AS discount
      FROM "PromoCode" p
      LEFT JOIN "Order" o ON o."promoCodeId" = p."id" AND o."status" = 'PAID'
      WHERE p."eventId" = ${eventId}
      GROUP BY p."code"
      ORDER BY orders DESC, p."code" ASC`),

    prisma.$queryRaw<{ refunded: bigint; tickets: number }[]>(Prisma.sql`
      SELECT COALESCE(SUM(oi."subtotalCents"), 0)::bigint AS refunded,
             COALESCE(SUM(oi."quantity"), 0)::int AS tickets
      FROM "OrderItem" oi
      JOIN "Order" o ON o."id" = oi."orderId"
      JOIN "TicketType" t ON t."id" = oi."ticketTypeId"
      WHERE t."eventId" = ${eventId} AND t."currency" = ${currency} AND o."status" = 'REFUNDED' AND o."isComp" = false`),

    prisma.ticket.count({ where: { eventId, status: { not: "VOID" }, order: { isComp: true } } }),
    prisma.ticket.count({ where: { eventId, status: "USED" } }),
    prisma.waitlistEntry.count({ where: { eventId, status: { in: ["WAITING", "NOTIFIED"] } } }),
    ratingSummary(eventId),
  ]);

  const paid: DayRow[] = dayRows.map((r) => ({ day: r.day, tickets: n(r.tickets), revenueCents: n(r.revenue), orders: n(r.orders) }));
  const ticketsSold = paid.reduce((sum, r) => sum + r.tickets, 0);
  const revenueCents = paid.reduce((sum, r) => sum + r.revenueCents, 0);
  const orders = paid.reduce((sum, r) => sum + r.orders, 0);

  // Everything the event can hold, or its capacity limit when it has one.
  const capacity = event.maxCapacity ?? types.reduce((sum, t) => sum + t.quantity, 0);

  const soldByType = new Map(typeRows.map((r) => [r.id, r]));

  return {
    currency,
    otherCurrencies, // revenue in these is left out of the totals
    summary: {
      ticketsSold,
      revenueCents,
      orders,
      averageOrderCents: orders > 0 ? Math.round(revenueCents / orders) : 0,
      discountCents: promoRows.reduce((sum, r) => sum + n(r.discount), 0),
      refundedCents: n(refundRows[0]?.refunded),
      refundedTickets: n(refundRows[0]?.tickets),
      compsIssued: comps,
      checkedIn,
      capacity,
      sellThroughPercent: sellThroughPercent(ticketsSold + comps, capacity),
      waiting,
      rating: rating.count > 0 ? { average: rating.average, count: rating.count } : null,
    },
    byDay: fillDays(paid, nairobiDay(now)),
    byTicketType: types.map((t) => {
      const row = soldByType.get(t.id);
      return {
        id: t.id,
        name: t.name,
        tier: t.tier,
        currency: t.currency,
        priceCents: t.priceCents,
        quantity: t.quantity,
        tickets: n(row?.tickets ?? 0),
        revenueCents: n(row?.revenue ?? 0),
      };
    }),
    promos: promoRows.map((r) => ({ code: r.code, orders: n(r.orders), discountCents: n(r.discount) })),
  };
}
// ==========================================
// END OF FILE: backend/src/modules/analytics/analytics.service.ts
// ==========================================