// ==========================================
// FILE: backend/src/modules/sellers/review.routes.ts
// PURPOSE: Seller applications: background for the admin, and messages between admin and applicant. Messages live in the audit log.
// ==========================================
import { Router, Request, Response, NextFunction } from "express";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import { prisma } from "../../config/database";
import { env } from "../../config/env";
import { authenticate, authorize } from "../../middleware/auth.middleware";
import { ApiError } from "../../utils/ApiError";
import { sendEmail } from "../../utils/email";
import { parse } from "../../utils/parse";
import { audit } from "../system/audit.service";

const router = Router();
const body = z.object({ message: z.string().trim().min(2).max(280) });
const idParam = z.object({ sellerId: z.string().min(1).max(64) });
const limiter = rateLimit({ windowMs: 60 * 60 * 1000, max: 20, standardHeaders: true, legacyHeaders: false });

async function thread(sellerId: string) {
  const rows = await prisma.auditLog.findMany({
    where: { targetId: sellerId, action: { in: ["seller.message_admin", "seller.message_applicant"] } },
    orderBy: { createdAt: "asc" },
    take: 100,
    select: { id: true, action: true, summary: true, createdAt: true },
  });
  return rows.map((r) => ({ id: r.id, fromAdmin: r.action === "seller.message_admin", text: r.summary, at: r.createdAt }));
}

async function ownProfile(userId: string) {
  const profile = await prisma.sellerProfile.findUnique({ where: { userId }, select: { id: true } });
  if (!profile) throw ApiError.notFound("No seller application found");
  return profile;
}

router.use(authenticate);

// The applicant's side. "/mine" must stay above "/:sellerId".
router.get("/mine", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const profile = await ownProfile(req.user!.sub);
    res.json({ success: true, data: await thread(profile.id) });
  } catch (err) {
    next(err);
  }
});

router.post("/mine", limiter, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { message } = parse(body, req.body);
    const profile = await ownProfile(req.user!.sub);
    await audit(req, { action: "seller.message_applicant", targetType: "seller", targetId: profile.id, summary: message });
    res.json({ success: true, data: await thread(profile.id) });
  } catch (err) {
    next(err);
  }
});

router.get("/:sellerId", authorize("ADMIN"), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { sellerId } = parse(idParam, req.params);
    const seller = await prisma.sellerProfile.findUnique({
      where: { id: sellerId },
      select: {
        kraPin: true,
        country: true,
        city: true,
        website: true,
        registrationNumber: true,
        about: true,
        vatRegistered: true,
        payoutMethod: true,
        user: { select: { createdAt: true, emailVerified: true, phone: true, _count: { select: { orders: true } } } },
        _count: { select: { events: true, followers: true } },
      },
    });
    if (!seller) throw ApiError.notFound("Seller not found");

    res.json({
      success: true,
      data: {
        daysOnSite: Math.floor((Date.now() - seller.user.createdAt.getTime()) / 86_400_000),
        joinedAt: seller.user.createdAt,
        emailVerified: Boolean(seller.user.emailVerified),
        phone: seller.user.phone,
        orders: seller.user._count.orders,
        events: seller._count.events,
        followers: seller._count.followers,
        kraPin: seller.kraPin,
        country: seller.country,
        city: seller.city,
        website: seller.website,
        registrationNumber: seller.registrationNumber,
        about: seller.about,
        vatRegistered: seller.vatRegistered,
        payoutMethod: seller.payoutMethod,
        messages: await thread(sellerId),
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post("/:sellerId", authorize("ADMIN"), limiter, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { sellerId } = parse(idParam, req.params);
    const { message } = parse(body, req.body);
    const seller = await prisma.sellerProfile.findUnique({ where: { id: sellerId }, select: { user: { select: { email: true } } } });
    if (!seller) throw ApiError.notFound("Seller not found");

    await audit(req, { action: "seller.message_admin", targetType: "seller", targetId: sellerId, summary: message });
    const link = `${env.APP_URL.replace(/\/+$/, "")}/seller`;
    const safe = message.replace(/&/g, "&amp;").replace(/</g, "&lt;");
    await sendEmail({
      to: seller.user.email,
      subject: "A question about your seller application",
      text: `${message}\n\nReply here: ${link}`,
      html: `<p>${safe}</p><p><a href="${link}">Reply on Ticket Take It</a></p>`,
    });
    res.json({ success: true, data: { sent: true } });
  } catch (err) {
    next(err);
  }
});

export default router;
// ==========================================
// END OF FILE: backend/src/modules/sellers/review.routes.ts
// ==========================================