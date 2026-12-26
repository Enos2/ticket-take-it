// ==========================================
// FILE: backend/src/modules/admin/reconciliation.routes.ts
// PURPOSE: Finds orders and payments from the last 30 days that disagree with each other. Read only.
// ==========================================
import { Router, Request, Response, NextFunction } from "express";
import { prisma } from "../../config/database";

const router = Router(); // mounted under analytics, which already requires an admin

const HOUR_MS = 60 * 60 * 1000;

interface Problem {
  id: string;
  kind: string;
  reference: string;
  amountCents: number;
  currency: string;
}

router.get("/", async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const since = new Date(Date.now() - 30 * 24 * HOUR_MS);

    const [paidOrders, strayMoney, stuck] = await Promise.all([
      prisma.order.findMany({
        where: { status: "PAID", isComp: false, totalCents: { gt: 0 }, paidAt: { gte: since } },
        select: {
          id: true,
          reference: true,
          totalCents: true,
          currency: true,
          payments: { where: { status: "SUCCEEDED" }, select: { amountCents: true, currency: true } },
        },
      }),
      prisma.payment.findMany({
        where: { status: "SUCCEEDED", createdAt: { gte: since }, order: { status: { in: ["PENDING", "CANCELLED", "EXPIRED"] } } },
        select: { id: true, amountCents: true, currency: true, order: { select: { reference: true } } },
        take: 200,
      }),
      prisma.payment.findMany({
        where: { status: "PENDING", createdAt: { gte: since, lt: new Date(Date.now() - HOUR_MS) }, order: { status: "PENDING" } },
        select: { id: true, amountCents: true, currency: true, order: { select: { reference: true } } },
        take: 200,
      }),
    ]);

    const problems: Problem[] = [];

    for (const order of paidOrders) {
      const received = order.payments.filter((p) => p.currency === order.currency).reduce((sum, p) => sum + p.amountCents, 0);
      if (received >= order.totalCents) continue;
      problems.push({
        id: order.id,
        kind: received === 0 ? "Paid order with no payment" : "Paid order, too little received",
        reference: order.reference,
        amountCents: order.totalCents - received,
        currency: order.currency,
      });
    }
    for (const p of strayMoney) {
      problems.push({ id: p.id, kind: "Money received, no tickets", reference: p.order.reference, amountCents: p.amountCents, currency: p.currency });
    }
    for (const p of stuck) {
      problems.push({ id: p.id, kind: "Payment stuck as pending", reference: p.order.reference, amountCents: p.amountCents, currency: p.currency });
    }

    res.json({ success: true, data: problems });
  } catch (err) {
    next(err);
  }
});

export default router;
// ==========================================
// END OF FILE: backend/src/modules/admin/reconciliation.routes.ts
// ==========================================