// ==========================================
// FILE: backend/src/modules/engagement/contact.routes.ts
// PURPOSE: A buyer's question to an organiser, delivered by email. The organiser's address is never shown.
// ==========================================
import { Router, Request, Response, NextFunction } from "express";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import { prisma } from "../../config/database";
import { authenticate } from "../../middleware/auth.middleware";
import { ApiError } from "../../utils/ApiError";
import { sendEmail } from "../../utils/email";
import { parse } from "../../utils/parse";
import { getOrganizer } from "./engagement.service";

const router = Router();

const idParam = z.object({ id: z.string().min(1).max(64) });
const body = z.object({ message: z.string().trim().min(10).max(1000) });

const escapeHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const contactLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req: Request) => req.user?.sub ?? "anonymous",
  message: { success: false, message: "You have sent several messages. Try again in an hour." },
});

router.post("/:id/contact", authenticate, contactLimiter, async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) throw ApiError.unauthorized();
    const { id } = parse(idParam, req.params);
    const { message } = parse(body, req.body);
    await getOrganizer(id); // refuses unknown or inactive organisers

    const [sender, seller] = await Promise.all([
      prisma.user.findUnique({ where: { id: req.user.sub }, select: { fullName: true, email: true, emailVerified: true } }),
      prisma.sellerProfile.findUnique({ where: { id }, select: { businessEmail: true } }),
    ]);
    if (!sender || !seller) throw ApiError.notFound("Not found");
    if (!sender.emailVerified) throw ApiError.badRequest("Verify your email address before sending messages.");

    const intro = `${sender.fullName} sent you a question on Ticket Take It. Reply to them at ${sender.email}.`;
    await sendEmail({
      to: seller.businessEmail,
      subject: `Question from a buyer: ${sender.fullName}`,
      text: `${intro}\n\n${message}`,
      html: `<p>${escapeHtml(intro)}</p><p style="white-space:pre-line">${escapeHtml(message)}</p>`,
    });

    res.json({ success: true, data: { sent: true } });
  } catch (err) {
    next(err);
  }
});

export default router;
// ==========================================
// END OF FILE: backend/src/modules/engagement/contact.routes.ts
// ==========================================