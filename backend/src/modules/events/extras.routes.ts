// ==========================================
// FILE: backend/src/modules/events/extras.routes.ts
// PURPOSE: An event's manager contact, sponsors, guide and private documents.
// ==========================================
import express, { Router, Request, Response, NextFunction } from "express";
import { z } from "zod";
import { prisma } from "../../config/database";
import { authenticate, authorize } from "../../middleware/auth.middleware";
import { galleryWriteLimiter } from "../../middleware/rateLimit.middleware";
import { ApiError } from "../../utils/ApiError";
import { sendEmail } from "../../utils/email";
import { parse } from "../../utils/parse";
import { audit } from "../system/audit.service";
import { getManagedEvent } from "./event.access";

const router = Router({ mergeParams: true });

const MAX_BYTES = 3 * 1024 * 1024;
const MAX_DOCUMENTS = 10;
const MAX_SPONSORS = 20;
// The first bytes of a file say what it really is, whatever its name claims.
const TYPES = [
  { mime: "application/pdf", magic: [0x25, 0x50, 0x44, 0x46] },
  { mime: "image/jpeg", magic: [0xff, 0xd8, 0xff] },
  { mime: "image/png", magic: [0x89, 0x50, 0x4e, 0x47] },
];

const https = z.string().trim().max(500).url().startsWith("https://");
const contactSchema = z.object({
  name: z.string().trim().min(2).max(100),
  role: z.string().trim().min(2).max(60),
  phone: z.string().trim().regex(/^\+?[0-9\s-]{6,20}$/, "Enter a valid phone number"),
  email: z.string().trim().toLowerCase().email(),
});
const sponsorSchema = z.object({ name: z.string().trim().min(2).max(100), website: https.optional(), logoUrl: https.optional() });
const documentSchema = z.object({ label: z.string().trim().min(2).max(80), name: z.string().trim().min(1).max(120) });
const guideSchema = z.object({ lineup: z.string().trim().max(1500), goodToKnow: z.string().trim().max(1500) });
const reviewSchema = z.object({ status: z.enum(["APPROVED", "REJECTED"]), note: z.string().trim().max(200).optional() });

type Handler = (req: Request, res: Response, eventId: string) => Promise<unknown>;

const open = (fn: Handler) => async (req: Request, res: Response, next: NextFunction) => {
  try {
    await fn(req, res, String(req.params.eventId));
  } catch (err) {
    next(err);
  }
};

// Only the organiser of this event, or an admin.
const managed = (fn: Handler) =>
  open(async (req, res, eventId) => {
    await getManagedEvent(req.user!.sub, req.user!.role, eventId);
    await fn(req, res, eventId);
  });

const guard = [authenticate, authorize("SELLER", "ADMIN")];
const sponsorFields = { id: true, name: true, website: true, logoUrl: true } as const;
const guideFields = { lineup: true, goodToKnow: true } as const;
const onSale = { status: { in: ["PUBLISHED" as const, "SOLD_OUT" as const] } };

// ---- public ----
router.get(
  "/sponsors",
  open(async (_req, res, eventId) => {
    const data = await prisma.eventSponsor.findMany({ where: { eventId, event: onSale }, select: sponsorFields, orderBy: { createdAt: "asc" } });
    res.json({ success: true, data });
  })
);

router.get(
  "/guide",
  open(async (_req, res, eventId) => {
    const data = await prisma.eventGuide.findFirst({ where: { eventId, event: onSale }, select: guideFields });
    res.json({ success: true, data });
  })
);

// ---- organiser and admin ----
// Paid sales brought in by each promoter link.
router.get(
  "/promoters",
  ...guard,
  managed(async (_req, res, eventId) => {
    const orders = await prisma.order.findMany({
      where: { status: "PAID", referral: { not: null }, items: { some: { ticketType: { eventId } } } },
      select: { referral: true, currency: true, items: { where: { ticketType: { eventId } }, select: { quantity: true, subtotalCents: true } } },
    });
    const totals = new Map<string, { name: string; orders: number; tickets: number; revenueCents: number; currency: string }>();
    for (const o of orders) {
      const row = totals.get(o.referral!) ?? { name: o.referral!, orders: 0, tickets: 0, revenueCents: 0, currency: o.currency };
      row.orders += 1;
      for (const item of o.items) {
        row.tickets += item.quantity;
        row.revenueCents += item.subtotalCents;
      }
      totals.set(row.name, row);
    }
    res.json({ success: true, data: [...totals.values()].sort((a, b) => b.revenueCents - a.revenueCents) });
  })
);

router.get(
  "/",
  ...guard,
  managed(async (_req, res, eventId) => {
    const [contact, guide, sponsors, documents, event] = await Promise.all([
      prisma.eventContact.findUnique({ where: { eventId }, select: { name: true, role: true, phone: true, email: true } }),
      prisma.eventGuide.findUnique({ where: { eventId }, select: guideFields }),
      prisma.eventSponsor.findMany({ where: { eventId }, select: sponsorFields, orderBy: { createdAt: "asc" } }),
      prisma.eventDocument.findMany({
        where: { eventId },
        select: { id: true, label: true, fileName: true, size: true, status: true, note: true },
        orderBy: { createdAt: "asc" },
      }),
      prisma.event.findUniqueOrThrow({
        where: { id: eventId },
        select: { seller: { select: { businessName: true, businessEmail: true, businessPhone: true, user: { select: { fullName: true, email: true } } } } },
      }),
    ]);
    res.json({ success: true, data: { contact, guide, sponsors, documents, organiser: event.seller } });
  })
);

router.put(
  "/contact",
  ...guard,
  galleryWriteLimiter,
  managed(async (req, res, eventId) => {
    const input = parse(contactSchema, req.body);
    await prisma.eventContact.upsert({ where: { eventId }, create: { eventId, ...input }, update: input });
    res.json({ success: true, data: input });
  })
);

router.put(
  "/guide",
  ...guard,
  galleryWriteLimiter,
  managed(async (req, res, eventId) => {
    const input = parse(guideSchema, req.body);
    await prisma.eventGuide.upsert({ where: { eventId }, create: { eventId, ...input }, update: input });
    res.json({ success: true, data: input });
  })
);

router.post(
  "/sponsors",
  ...guard,
  galleryWriteLimiter,
  managed(async (req, res, eventId) => {
    const input = parse(sponsorSchema, req.body);
    if ((await prisma.eventSponsor.count({ where: { eventId } })) >= MAX_SPONSORS) throw ApiError.badRequest("That is the most sponsors an event can have");
    const data = await prisma.eventSponsor.create({ data: { eventId, ...input }, select: sponsorFields });
    res.status(201).json({ success: true, data });
  })
);

router.delete(
  "/sponsors/:itemId",
  ...guard,
  managed(async (req, res, eventId) => {
    await prisma.eventSponsor.deleteMany({ where: { id: String(req.params.itemId), eventId } });
    res.json({ success: true, data: null });
  })
);

router.post(
  "/documents",
  ...guard,
  galleryWriteLimiter,
  express.raw({ type: TYPES.map((t) => t.mime), limit: MAX_BYTES }),
  managed(async (req, res, eventId) => {
    const { label, name } = parse(documentSchema, req.query);
    const data: unknown = req.body;
    if (!Buffer.isBuffer(data) || data.length === 0) throw ApiError.badRequest("Choose a PDF, JPG or PNG file");
    const type = TYPES.find((t) => t.magic.every((byte, i) => data[i] === byte));
    if (!type) throw ApiError.badRequest("That file is not a real PDF, JPG or PNG");
    if ((await prisma.eventDocument.count({ where: { eventId } })) >= MAX_DOCUMENTS) throw ApiError.badRequest("Remove a document before adding another");

    const saved = await prisma.eventDocument.create({
      data: { eventId, label, fileName: name.replace(/[^\w. -]/g, "_"), mimeType: type.mime, size: data.length, data },
      select: { id: true },
    });
    res.status(201).json({ success: true, data: saved });
  })
);

router.get(
  "/documents/:itemId",
  ...guard,
  managed(async (req, res, eventId) => {
    const doc = await prisma.eventDocument.findFirst({ where: { id: String(req.params.itemId), eventId } });
    if (!doc) throw ApiError.notFound("Document not found");
    res.set({
      "Content-Type": doc.mimeType,
      "Content-Disposition": `attachment; filename="${doc.fileName}"`,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "no-store",
    });
    res.send(Buffer.from(doc.data));
  })
);

// An admin accepts or rejects a permit. A rejection needs a reason, and the organiser is emailed.
router.patch(
  "/documents/:itemId",
  authenticate,
  authorize("ADMIN"),
  managed(async (req, res, eventId) => {
    const { status, note } = parse(reviewSchema, req.body);
    if (status === "REJECTED" && !note) throw ApiError.badRequest("Say why the document is rejected");
    const doc = await prisma.eventDocument.findFirst({
      where: { id: String(req.params.itemId), eventId },
      select: { id: true, label: true, event: { select: { title: true, seller: { select: { businessEmail: true } } } } },
    });
    if (!doc) throw ApiError.notFound("Document not found");

    await prisma.eventDocument.update({ where: { id: doc.id }, data: { status, note: status === "REJECTED" ? note : null } });
    await audit(req, { action: "event.document_review", targetType: "event", targetId: eventId, summary: `${status}: ${doc.label} for ${doc.event.title}` });
    if (status === "REJECTED") {
      const text = `Your document "${doc.label}" for ${doc.event.title} was not accepted: ${note}\n\nPlease upload a new one.`;
      const safe = text.replace(/&/g, "&amp;").replace(/</g, "&lt;");
      await sendEmail({ to: doc.event.seller.businessEmail, subject: `Document not accepted: ${doc.event.title}`, text, html: `<p style="white-space:pre-line">${safe}</p>` });
    }
    res.json({ success: true, data: null });
  })
);

router.delete(
  "/documents/:itemId",
  ...guard,
  managed(async (req, res, eventId) => {
    await prisma.eventDocument.deleteMany({ where: { id: String(req.params.itemId), eventId } });
    res.json({ success: true, data: null });
  })
);

export default router;
// ==========================================
// END OF FILE: backend/src/modules/events/extras.routes.ts
// ==========================================