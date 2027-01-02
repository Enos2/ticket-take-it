// ==========================================
// FILE: backend/src/modules/tickets/priceWatch.ts
// PURPOSE: Records every change to a ticket's price or quantity, with how many had sold by then.
// ==========================================
import { Request, Response, NextFunction } from "express";
import { prisma } from "../../config/database";
import { logger } from "../../utils/logger";
import { audit } from "../system/audit.service";

const fields = { name: true, priceCents: true, quantity: true, sold: true, currency: true, eventId: true, event: { select: { title: true } } } as const;
const money = (cents: number, currency: string) => `${currency} ${(cents / 100).toLocaleString("en-KE")}`;

// Runs in front of PATCH /events/:eventId/tickets/:ticketId and acts only if the update succeeds.
export async function watchTicketChanges(req: Request, res: Response, next: NextFunction) {
  const id = String(req.params.ticketId);
  try {
    const before = await prisma.ticketType.findUnique({ where: { id }, select: fields });
    if (before) {
      res.on("finish", () => {
        if (res.statusCode >= 300) return;
        record(req, id, before).catch((err) => logger.error({ err, id }, "Could not record the ticket change"));
      });
    }
    next();
  } catch (err) {
    next(err);
  }
}

async function record(req: Request, id: string, before: { priceCents: number; quantity: number }) {
  const after = await prisma.ticketType.findUnique({ where: { id }, select: fields });
  if (!after) return;

  const changes: string[] = [];
  if (after.priceCents !== before.priceCents) changes.push(`price ${money(before.priceCents, after.currency)} to ${money(after.priceCents, after.currency)}`);
  if (after.quantity !== before.quantity) changes.push(`quantity ${before.quantity} to ${after.quantity}`);
  if (changes.length === 0) return;

  await audit(req, {
    action: "event.ticket_changed",
    targetType: "event",
    targetId: after.eventId,
    summary: `${after.event.title}, ${after.name}: ${changes.join("; ")} (${after.sold} sold or held)`.slice(0, 280),
  });
}
// ==========================================
// END OF FILE: backend/src/modules/tickets/priceWatch.ts
// ==========================================