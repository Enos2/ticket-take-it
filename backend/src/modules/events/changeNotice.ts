// ==========================================
// FILE: backend/src/modules/events/changeNotice.ts
// PURPOSE: When an event's time or place changes, emails everyone holding a ticket and records the change.
// ==========================================
import { Request, Response, NextFunction } from "express";
import { prisma } from "../../config/database";
import { env } from "../../config/env";
import { sendEmail } from "../../utils/email";
import { logger } from "../../utils/logger";
import { audit } from "../system/audit.service";

const fields = { title: true, slug: true, status: true, startsAt: true, endsAt: true, venue: true, city: true } as const;
const when = (d: Date) => d.toLocaleString("en-KE", { timeZone: "Africa/Nairobi", dateStyle: "full", timeStyle: "short" });
const escapeHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function announce(req: Request, eventId: string, before: { startsAt: Date; venue: string; city: string }) {
  const after = await prisma.event.findUnique({ where: { id: eventId }, select: fields });
  if (!after || (after.status !== "PUBLISHED" && after.status !== "SOLD_OUT")) return;

  const changes: string[] = [];
  if (after.startsAt.getTime() !== before.startsAt.getTime()) changes.push(`New time: ${when(after.startsAt)} (was ${when(before.startsAt)})`);
  if (after.venue !== before.venue || after.city !== before.city) changes.push(`New venue: ${after.venue}, ${after.city} (was ${before.venue}, ${before.city})`);
  if (changes.length === 0) return;

  await audit(req, { action: "event.changed", targetType: "event", targetId: eventId, summary: `${after.title}: ${changes.join("; ")}`.slice(0, 280) });

  const holders = await prisma.ticket.findMany({
    where: { eventId, status: "VALID" },
    distinct: ["userId"],
    select: { user: { select: { email: true } } },
  });
  const link = `${env.APP_URL.replace(/\/+$/, "")}/events/${after.slug}`;
  const text = `${after.title} has changed.\n\n${changes.join("\n")}\n\nYour ticket is still valid. If you can no longer attend, see our refund policy.\n${link}`;

  // One at a time, to stay within the email provider's rate limit.
  for (const holder of holders) {
    await sendEmail({
      to: holder.user.email,
      subject: `Change to ${after.title}`,
      text,
      html: `<p style="white-space:pre-line">${escapeHtml(text)}</p>`,
    });
    await pause(env.NODE_ENV === "test" ? 0 : 600);
  }
}

// Runs in front of PATCH /events/:eventId. It remembers the old details and acts only if the update succeeds.
export async function watchEventChanges(req: Request, res: Response, next: NextFunction) {
  const eventId = String(req.params.eventId);
  try {
    const before = await prisma.event.findUnique({ where: { id: eventId }, select: fields });
    if (before) {
      res.on("finish", () => {
        if (res.statusCode >= 300) return;
        announce(req, eventId, before).catch((err) => logger.error({ err, eventId }, "Could not send the event change notice"));
      });
    }
    next();
  } catch (err) {
    next(err);
  }
}
// ==========================================
// END OF FILE: backend/src/modules/events/changeNotice.ts
// ==========================================