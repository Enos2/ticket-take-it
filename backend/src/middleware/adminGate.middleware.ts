// ==========================================
// FILE: backend/src/middleware/adminGate.middleware.ts
// PURPOSE: Stops insider interference: admins can't buy, reserve or receive tickets. Attempts are recorded.
// ==========================================
import { Router, Request, Response, NextFunction } from "express";
import { prisma } from "../config/database";
import { ApiError } from "../utils/ApiError";
import { audit } from "../modules/system/audit.service";
import { authenticate } from "./auth.middleware";

const gate = Router();

async function noAdmins(req: Request, _res: Response, next: NextFunction) {
  if (req.user?.role === "ADMIN") {
    await audit(req, { action: "security.admin_blocked", summary: `Admin blocked from ${req.method} ${req.path}` });
    return next(ApiError.forbidden("Admin accounts can't buy, reserve or receive tickets."));
  }
  return next();
}

async function noAdminRecipient(req: Request, _res: Response, next: NextFunction) {
  const body = req.body as { toEmail?: unknown; recipientEmail?: unknown } | undefined;
  const email = body?.toEmail ?? body?.recipientEmail;
  if (typeof email !== "string") return next(); // the route's own validation reports this

  try {
    const admin = await prisma.user.findFirst({
      where: { role: "ADMIN", email: { equals: email.trim(), mode: "insensitive" } },
      select: { id: true },
    });
    if (admin) await audit(req, { action: "security.admin_recipient_blocked", summary: `Tried to send tickets to an admin account: ${email.trim()}` });
    return next(admin ? ApiError.forbidden("Tickets can't be sent to this account.") : undefined);
  } catch (err) {
    return next(err);
  }
}

// Buying and paying
gate.post("/orders", authenticate, noAdmins);
gate.post("/payments/initialize/:orderId", authenticate, noAdmins);
gate.post("/resale/listings/:listingId/buy", authenticate, noAdmins);

// Receiving and queueing
gate.post("/transfers/:transferId/accept", authenticate, noAdmins);
gate.post("/events/:eventId/waitlist", authenticate, noAdmins);

// Reserving and giving out
gate.post("/events/:eventId/comps", authenticate, noAdmins, noAdminRecipient);
gate.post("/events/:eventId/seating/block", authenticate, noAdmins);
gate.post("/events/:eventId/seating/give", authenticate, noAdmins, noAdminRecipient);
gate.post("/transfers", authenticate, noAdminRecipient);

export default gate;
// ==========================================
// END OF FILE: backend/src/middleware/adminGate.middleware.ts
// ==========================================