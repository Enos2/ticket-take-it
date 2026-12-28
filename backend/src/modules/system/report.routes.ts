// ==========================================
// FILE: backend/src/modules/system/report.routes.ts
// PURPOSE: Lets a signed-in person report a suspicious event. It is recorded, and admins are told by email.
// ==========================================
import { Router, Request, Response, NextFunction } from "express";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import { prisma } from "../../config/database";
import { env } from "../../config/env";
import { authenticate } from "../../middleware/auth.middleware";
import { ApiError } from "../../utils/ApiError";
import { sendEmail } from "../../utils/email";
import { parse } from "../../utils/parse";
import { audit } from "./audit.service";

const router = Router();

const body = z.object({
  slug: z.string().min(1).max(200),
  reason: z.string().trim().min(10).max(1000),
});

const escapeHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const reportLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 3,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req: Request) => req.user?.sub ?? "anonymous",
  message: { success: false, message: "You have sent several reports. Try again in an hour." },
});

router.post("/event", authenticate, reportLimiter, async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) throw ApiError.unauthorized();
    const { slug, reason } = parse(body, req.body);

    const [event, sender, admins] = await Promise.all([
      prisma.event.findUnique({ where: { slug }, select: { title: true } }),
      prisma.user.findUnique({ where: { id: req.user.sub }, select: { email: true } }),
      prisma.user.findMany({ where: { role: "ADMIN", isActive: true }, select: { email: true }, take: 10 }),
    ]);
    if (!event || !sender) throw ApiError.notFound("Event not found");

    const link = `${env.APP_URL.replace(/\/+$/, "")}/events/${encodeURIComponent(slug)}`;
    const text = `${sender.email} reported "${event.title}".\n${link}\n\n${reason}`;

    // Recorded first, so a report is never lost if the email fails.
    await audit(req, { action: "security.event_reported", summary: `${sender.email} reported "${event.title}": ${reason.slice(0, 200)}` });

    for (const admin of admins) {
      await sendEmail({
        to: admin.email,
        subject: `Event reported: ${event.title}`,
        text,
        html: `<p style="white-space:pre-line">${escapeHtml(text)}</p>`,
      });
    }

    res.json({ success: true, data: { sent: true } });
  } catch (err) {
    next(err);
  }
});

export default router;
// ==========================================
// END OF FILE: backend/src/modules/system/report.routes.ts
// ==========================================