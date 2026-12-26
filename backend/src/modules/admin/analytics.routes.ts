// ==========================================
// FILE: backend/src/modules/admin/analytics.routes.ts
// PURPOSE: Platform-wide sales figures for admins, plus the payment reconciliation check.
// ==========================================
import { Router, Request, Response, NextFunction } from "express";
import { z } from "zod";
import { prisma } from "../../config/database";
import { authenticate, authorize } from "../../middleware/auth.middleware";
import { parse } from "../../utils/parse";
import reconciliationRoutes from "./reconciliation.routes";

const router = Router();
const query = z.object({ days: z.coerce.number().int().min(7).max(90).default(30) });

const DAY_MS = 24 * 60 * 60 * 1000;
const OFFSET_MS = 3 * 60 * 60 * 1000; // Nairobi is UTC+3
const dayOf = (d: Date) => new Date(d.getTime() + OFFSET_MS).toISOString().slice(0, 10);

interface Total {
  name: string;
  tickets: number;
  revenueCents: number;
}

router.use(authenticate, authorize("ADMIN"));
router.use("/reconciliation", reconciliationRoutes);

router.get("/", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { days } = parse(query, req.query);
    // Starts at midnight in Nairobi, so the first day is a whole day.
    const today = Math.floor((Date.now() + OFFSET_MS) / DAY_MS);
    const since = new Date((today - days + 1) * DAY_MS - OFFSET_MS);

    const [orders, payments, newUsers] = await Promise.all([
      prisma.order.findMany({
        where: { status: "PAID", isComp: false, isResale: false, paidAt: { gte: since } },
        select: {
          paidAt: true,
          totalCents: true,
          currency: true,
          items: {
            select: {
              quantity: true,
              subtotalCents: true,
              ticketType: { select: { event: { select: { id: true, title: true, seller: { select: { id: true, businessName: true } } } } } },
            },
          },
        },
      }),
      prisma.payment.groupBy({ by: ["provider"], where: { status: "SUCCEEDED", createdAt: { gte: since } }, _count: { _all: true } }),
      prisma.user.count({ where: { createdAt: { gte: since } } }),
    ]);

    // Money in different currencies can't be added, so the most used one is reported.
    const counts = new Map<string, number>();
    for (const o of orders) counts.set(o.currency, (counts.get(o.currency) ?? 0) + 1);
    const currency = [...counts].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "KES";

    const byDay = Array.from({ length: days }, (_, i) => ({
      day: dayOf(new Date(since.getTime() + i * DAY_MS)),
      tickets: 0,
      revenueCents: 0,
      orders: 0,
    }));
    const dayIndex = new Map(byDay.map((d) => [d.day, d]));
    const events = new Map<string, Total>();
    const sellers = new Map<string, Total>();

    const addTo = (map: Map<string, Total>, id: string, name: string, tickets: number, cents: number) => {
      const row = map.get(id) ?? { name, tickets: 0, revenueCents: 0 };
      row.tickets += tickets;
      row.revenueCents += cents;
      map.set(id, row);
    };

    for (const order of orders) {
      if (order.currency !== currency || !order.paidAt) continue;
      const day = dayIndex.get(dayOf(order.paidAt));
      if (!day) continue;
      day.orders += 1;
      day.revenueCents += order.totalCents;
      for (const item of order.items) {
        const { event } = item.ticketType;
        day.tickets += item.quantity;
        addTo(events, event.id, event.title, item.quantity, item.subtotalCents);
        addTo(sellers, event.seller.id, event.seller.businessName, item.quantity, item.subtotalCents);
      }
    }

    const top = (map: Map<string, Total>) => [...map.values()].sort((a, b) => b.revenueCents - a.revenueCents).slice(0, 5);

    res.json({
      success: true,
      data: {
        currency,
        otherCurrencies: [...counts.keys()].filter((c) => c !== currency),
        byDay,
        topEvents: top(events),
        topSellers: top(sellers),
        payments: payments.map((p) => ({ provider: p.provider, count: p._count._all })),
        newUsers,
      },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
// ==========================================
// END OF FILE: backend/src/modules/admin/analytics.routes.ts
// ==========================================