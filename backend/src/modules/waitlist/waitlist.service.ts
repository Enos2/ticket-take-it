// ==========================================
// FILE: backend/src/modules/waitlist/waitlist.service.ts
// PURPOSE: Waitlist for sold-out events: joining, leaving, the organiser's view, and the job that tells people tickets are back.
// ==========================================
import { Prisma, Role } from "@prisma/client";
import { prisma } from "../../config/database";
import { env } from "../../config/env";
import { ApiError } from "../../utils/ApiError";
import { logger } from "../../utils/logger";
import { sendEmail } from "../../utils/email";
import { waitlistAvailableEmail } from "../../utils/waitlistTemplates";
import { publicAvailability } from "../events/capacity.service";
import { getManagedEvent } from "../events/event.access";
import { planNotifications } from "./waitlist.rules";
import { JoinWaitlistInput } from "./waitlist.schema";

// How long a notified person has to buy before the next person in line is told.
export const NOTICE_HOURS = 2;
const MAX_EVENTS_PER_RUN = 50;
const MAX_LINE_PER_EVENT = 200;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
// Stays under the email provider's rate limit. Tests don't wait.
const pause = () => (env.NODE_ENV === "test" ? Promise.resolve() : sleep(600));

const isUnique = (err: unknown) => err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002";
const ACTIVE = ["WAITING", "NOTIFIED"] as const;

const stockSelect = {
  quantity: true,
  sold: true,
  hostReserved: true,
  hostIssued: true,
  isActive: true,
  tier: true,
  endsAt: true,
} as const;

// ---------------------------------------------------------------- buyers

export async function joinWaitlist(userId: string, eventId: string, input: JoinWaitlistInput) {
  const event = await prisma.event.findUnique({
    where: { id: eventId },
    select: { status: true, endsAt: true, maxCapacity: true, ticketTypes: { select: stockSelect } },
  });
  if (!event || (event.status !== "PUBLISHED" && event.status !== "SOLD_OUT") || event.endsAt < new Date()) {
    throw ApiError.notFound("Event not found");
  }
  if (!event.ticketTypes.some((t) => t.isActive)) throw ApiError.badRequest("This event has no tickets on sale");

  // The status can lag behind for a moment, so the real stock decides.
  if (publicAvailability(event.maxCapacity, event.ticketTypes) > 0) {
    throw ApiError.badRequest("Tickets are still on sale. You can buy them now");
  }

  try {
    return await prisma.waitlistEntry.create({ data: { eventId, userId, quantity: input.quantity } });
  } catch (err) {
    if (isUnique(err)) throw ApiError.conflict("You are already on the waitlist for this event");
    throw err;
  }
}

// The person's own place in line for one event, or null.
export async function getMyEntry(userId: string, eventId: string) {
  const entry = await prisma.waitlistEntry.findFirst({
    where: { userId, eventId, status: { in: [...ACTIVE] } },
  });
  if (!entry) return null;

  const position =
    entry.status === "WAITING"
      ? (await prisma.waitlistEntry.count({ where: { eventId, status: "WAITING", createdAt: { lt: entry.createdAt } } })) + 1
      : null;
  return { ...entry, position };
}

export async function leaveWaitlist(userId: string, eventId: string, entryId: string) {
  const left = await prisma.waitlistEntry.updateMany({
    where: { id: entryId, eventId, userId, status: { in: [...ACTIVE] } },
    data: { status: "CANCELLED" },
  });
  if (left.count === 0) throw ApiError.notFound("Waitlist entry not found");
}

// ---------------------------------------------------------------- organisers

// How many people are waiting and for how many tickets. Names only: contact details stay private.
export async function listForEvent(userId: string, role: Role, eventId: string) {
  await getManagedEvent(userId, role, eventId);

  const waiting = await prisma.waitlistEntry.findMany({
    where: { eventId, status: { in: [...ACTIVE] } },
    orderBy: { createdAt: "asc" },
    take: 500,
    select: { id: true, quantity: true, status: true, createdAt: true, notifiedAt: true, user: { select: { fullName: true } } },
  });

  return {
    people: waiting.length,
    tickets: waiting.reduce((sum, w) => sum + w.quantity, 0),
    entries: waiting.map((w) => ({
      id: w.id,
      name: w.user.fullName,
      quantity: w.quantity,
      status: w.status,
      joinedAt: w.createdAt,
      notifiedAt: w.notifiedAt,
    })),
  };
}

// ---------------------------------------------------------------- after a purchase

// Someone who just placed an order is no longer waiting. A failure here never fails the order.
export async function completeWaitlistSafely(userId: string, eventIds: string[]): Promise<void> {
  try {
    await prisma.waitlistEntry.updateMany({
      where: { userId, eventId: { in: eventIds }, status: { in: [...ACTIVE] } },
      data: { status: "PURCHASED" },
    });
  } catch (err) {
    logger.error({ err }, "Could not update the waitlist after an order");
  }
}

// ---------------------------------------------------------------- background job

// Runs every minute. Closes old notices and ended events, then tells the next people in line when tickets are back.
// A notice is not a hold, but we never tell more people than there are tickets, counting those already told and still within their time.
// Returns how many people were told.
export async function notifyWaitlists(): Promise<number> {
  const now = new Date();

  await prisma.waitlistEntry.updateMany({
    where: { status: "NOTIFIED", expiresAt: { lt: now } },
    data: { status: "EXPIRED" },
  });
  await prisma.waitlistEntry.updateMany({
    where: { status: { in: [...ACTIVE] }, event: { endsAt: { lt: now } } },
    data: { status: "EXPIRED" },
  });

  const waitingEvents = await prisma.waitlistEntry.findMany({
    where: { status: "WAITING", event: { status: "PUBLISHED", endsAt: { gte: now } } },
    distinct: ["eventId"],
    select: { eventId: true },
    take: MAX_EVENTS_PER_RUN,
  });

  let told = 0;

  for (const { eventId } of waitingEvents) {
    const event = await prisma.event.findUnique({
      where: { id: eventId },
      select: { title: true, slug: true, maxCapacity: true, ticketTypes: { select: stockSelect } },
    });
    if (!event) continue;

    const available = publicAvailability(event.maxCapacity, event.ticketTypes, now);
    const promised = await prisma.waitlistEntry.aggregate({
      where: { eventId, status: "NOTIFIED", expiresAt: { gte: now } },
      _sum: { quantity: true },
    });
    const room = available - (promised._sum.quantity ?? 0);
    if (room <= 0) continue;

    const inLine = await prisma.waitlistEntry.findMany({
      where: { eventId, status: "WAITING", user: { isActive: true } },
      orderBy: { createdAt: "asc" },
      take: MAX_LINE_PER_EVENT,
      select: { id: true, quantity: true, user: { select: { email: true, fullName: true } } },
    });

    const chosen = new Set(planNotifications(inLine, room));
    for (const person of inLine) {
      if (!chosen.has(person.id)) continue;

      // Claim first: if two servers run at once, only one gets to send.
      const claimed = await prisma.waitlistEntry.updateMany({
        where: { id: person.id, status: "WAITING" },
        data: { status: "NOTIFIED", notifiedAt: now, expiresAt: new Date(now.getTime() + NOTICE_HOURS * 60 * 60 * 1000) },
      });
      if (claimed.count === 0) continue;

      await sendEmail({
        to: person.user.email,
        ...waitlistAvailableEmail({
          name: person.user.fullName,
          eventTitle: event.title,
          slug: event.slug,
          quantity: person.quantity,
          hours: NOTICE_HOURS,
        }),
      });
      told++;
      await pause();
    }
  }

  return told;
}
// ==========================================
// END OF FILE: backend/src/modules/waitlist/waitlist.service.ts
// ==========================================