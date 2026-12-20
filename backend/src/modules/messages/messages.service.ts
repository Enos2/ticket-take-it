// ==========================================
// FILE: backend/src/modules/messages/messages.service.ts
// PURPOSE: Lets an organiser send one message to everyone who holds a ticket to their event, through the email queue, with a record of what was sent.
// ==========================================
import { Role } from "@prisma/client";
import { prisma } from "../../config/database";
import { ApiError } from "../../utils/ApiError";
import { sendEmail } from "../../utils/email";
import { organizerMessageEmail } from "../../utils/messageTemplates";
import { getManagedEvent } from "../events/event.access";
import { MAX_MESSAGES_PER_DAY, MAX_RECIPIENTS, SendMessageInput } from "./messages.schema";

const DAY_MS = 24 * 60 * 60 * 1000;

// A message makes sense while the event is on sale or after it. A cancelled event has its own notice, and a draft has no ticket holders.
const MESSAGEABLE = ["PUBLISHED", "SOLD_OUT", "COMPLETED"] as const;

// Each person once, however many tickets they hold. Voided tickets don't count, and closed accounts are left out.
function holdersOf(eventId: string, take?: number) {
  return prisma.user.findMany({
    where: { isActive: true, deletedAt: null, tickets: { some: { eventId, status: { not: "VOID" } } } },
    select: { id: true, email: true, fullName: true },
    orderBy: { createdAt: "asc" },
    ...(take ? { take } : {}),
  });
}

export async function audience(userId: string, role: Role, eventId: string) {
  await getManagedEvent(userId, role, eventId);
  const count = await prisma.user.count({
    where: { isActive: true, deletedAt: null, tickets: { some: { eventId, status: { not: "VOID" } } } },
  });
  return { count };
}

export async function listMessages(userId: string, role: Role, eventId: string) {
  await getManagedEvent(userId, role, eventId);
  const [items, sentToday] = await Promise.all([
    prisma.eventMessage.findMany({
      where: { eventId },
      orderBy: { createdAt: "desc" },
      take: 50,
      select: { id: true, subject: true, body: true, recipientCount: true, createdAt: true },
    }),
    prisma.eventMessage.count({ where: { eventId, createdAt: { gte: new Date(Date.now() - DAY_MS) } } }),
  ]);
  return { items, left: Math.max(0, MAX_MESSAGES_PER_DAY - sentToday), perDay: MAX_MESSAGES_PER_DAY };
}

export async function sendMessage(userId: string, role: Role, eventId: string, input: SendMessageInput) {
  const event = await getManagedEvent(userId, role, eventId);
  if (!(MESSAGEABLE as readonly string[]).includes(event.status)) {
    throw ApiError.badRequest("You can message ticket holders once the event is on sale");
  }

  const [organizer, sender] = await Promise.all([
    prisma.sellerProfile.findUnique({ where: { id: event.sellerId }, select: { businessName: true, businessEmail: true } }),
    prisma.user.findUnique({ where: { id: userId }, select: { email: true, fullName: true } }),
  ]);
  if (!organizer || !sender) throw ApiError.notFound("Event not found");

  const render = (name: string, test: boolean) =>
    organizerMessageEmail({
      name,
      eventTitle: event.title,
      organizerName: organizer.businessName,
      organizerEmail: organizer.businessEmail,
      subject: input.subject,
      body: input.body,
      test,
    });

  // A test goes only to the person sending it. It is not counted and not recorded.
  if (input.testOnly) {
    const delivered = await sendEmail({ to: sender.email, ...render(sender.fullName, true) }, { persist: false });
    return { test: true as const, delivered };
  }

  const sentToday = await prisma.eventMessage.count({ where: { eventId, createdAt: { gte: new Date(Date.now() - DAY_MS) } } });
  if (sentToday >= MAX_MESSAGES_PER_DAY) {
    throw ApiError.tooManyRequests(`You can send ${MAX_MESSAGES_PER_DAY} messages per event in a day. Try again tomorrow`);
  }

  const holders = await holdersOf(eventId, MAX_RECIPIENTS + 1);
  if (holders.length === 0) throw ApiError.badRequest("Nobody holds a ticket to this event yet");
  if (holders.length > MAX_RECIPIENTS) throw ApiError.badRequest(`This event has more than ${MAX_RECIPIENTS} ticket holders. Contact support to message them`);

  // The record and every email are saved together: either all of it happens, or none.
  // The emails then go out through the queue, which sends them at a rate the email provider accepts and retries any that fail.
  const message = await prisma.$transaction(async (tx) => {
    const created = await tx.eventMessage.create({
      data: { eventId, sentById: userId, subject: input.subject, body: input.body, recipientCount: holders.length },
      select: { id: true, subject: true, recipientCount: true, createdAt: true },
    });
    await tx.emailOutbox.createMany({
      data: holders.map((h) => {
        const email = render(h.fullName, false);
        return { toEmail: h.email, subject: email.subject, html: email.html, text: email.text };
      }),
    });
    return created;
  });

  return { test: false as const, message, eventTitle: event.title };
}
// ==========================================
// END OF FILE: backend/src/modules/messages/messages.service.ts
// ==========================================