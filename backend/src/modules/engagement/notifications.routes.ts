// ==========================================
// FILE: backend/src/modules/engagement/notifications.routes.ts
// PURPOSE: What needs the signed-in person's attention, worked out from existing records.
// ==========================================
import { Router, Request, Response, NextFunction } from "express";
import { prisma } from "../../config/database";
import { authenticate } from "../../middleware/auth.middleware";
import { ApiError } from "../../utils/ApiError";

const router = Router();
const DAY_MS = 24 * 60 * 60 * 1000;

interface Notice {
  id: string; // stays the same between requests, so "seen" can be remembered
  title: string;
  body: string;
  href: string;
}

router.get("/", authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) throw ApiError.unauthorized();
    const userId = req.user.sub;
    const now = new Date();
    const recent = new Date(now.getTime() - 14 * DAY_MS);
    const soon = new Date(now.getTime() + 7 * DAY_MS);

    const me = await prisma.user.findUnique({ where: { id: userId }, select: { email: true, emailVerified: true } });
    if (!me) throw ApiError.notFound("Account not found");

    const [transfers, unpaid, tickets, follows, mine] = await Promise.all([
      me.emailVerified
        ? prisma.ticketTransfer.findMany({
            where: { toEmail: me.email.toLowerCase(), status: "PENDING", expiresAt: { gt: now } },
            select: { id: true },
            take: 10,
          })
        : Promise.resolve([]),
      prisma.order.findMany({
        where: { userId, status: "PENDING", reservationExpiresAt: { gt: now } },
        select: { id: true, reference: true },
        take: 5,
      }),
      prisma.ticket.findMany({
        where: { userId, status: "VALID", event: { startsAt: { gt: now, lt: soon }, status: { not: "CANCELLED" } } },
        select: { event: { select: { id: true, title: true } } },
        distinct: ["eventId"],
        take: 10,
      }),
      prisma.event.findMany({
        where: { status: "PUBLISHED", endsAt: { gt: now }, announcedAt: { gt: recent }, seller: { followers: { some: { userId } } } },
        select: { id: true, slug: true, title: true, seller: { select: { businessName: true } } },
        orderBy: { announcedAt: "desc" },
        take: 10,
      }),
      prisma.event.findMany({
        where: { seller: { userId }, status: { in: ["REJECTED", "TAKEN_DOWN"] }, reviewedAt: { gt: recent } },
        select: { id: true, title: true, reviewNote: true, reviewedAt: true },
        take: 10,
      }),
    ]);

    const items: Notice[] = [
      ...transfers.map((t) => ({ id: `transfer-${t.id}`, title: "A ticket is waiting for you", body: "Accept or decline it.", href: "/account/transfers" })),
      ...unpaid.map((o) => ({ id: `unpaid-${o.id}`, title: "Finish your payment", body: `Order ${o.reference} is still held for you.`, href: `/account/orders/${o.id}` })),
      ...mine.map((e) => ({
        id: `review-${e.id}-${e.reviewedAt?.getTime()}`,
        title: `${e.title} needs changes`,
        body: e.reviewNote ?? "Open the event for details.",
        href: `/seller/events/${e.id}`,
      })),
      ...tickets.map((t) => ({ id: `soon-${t.event.id}`, title: `${t.event.title} is coming up`, body: "Have your QR code ready.", href: "/account/tickets" })),
      ...follows.map((e) => ({ id: `new-${e.id}`, title: `New from ${e.seller.businessName}`, body: e.title, href: `/events/${e.slug}` })),
    ];

    if (req.user.role === "ADMIN") {
      const [events, sellers] = await Promise.all([
        prisma.event.count({ where: { status: "PENDING_REVIEW" } }),
        prisma.sellerProfile.count({ where: { status: "PENDING" } }),
      ]);
      // The count is part of the id, so a change shows as unread again.
      if (events > 0) items.unshift({ id: `admin-events-${events}`, title: `Events to review: ${events}`, body: "Waiting for a decision.", href: "/admin/events" });
      if (sellers > 0) items.unshift({ id: `admin-sellers-${sellers}`, title: `Seller applications: ${sellers}`, body: "Waiting for a decision.", href: "/admin/sellers" });
      const refunds = await prisma.order.count({ where: { status: "REFUNDED", refundedAt: { gt: recent } } });
      if (refunds > 0) items.push({ id: `admin-refunds-${refunds}`, title: "Recent refunds", body: "Check the refund queue for money still owed.", href: "/admin/refunds" });
    }

    res.json({ success: true, data: items });
  } catch (err) {
    next(err);
  }
});

export default router;
// ==========================================
// END OF FILE: backend/src/modules/engagement/notifications.routes.ts
// ==========================================