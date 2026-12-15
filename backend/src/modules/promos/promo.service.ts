// ==========================================
// FILE: backend/src/modules/promos/promo.service.ts
// PURPOSE: Promo codes: sellers create and manage them, buyers check them, and the order flow redeems and releases them.
// ==========================================
import { Prisma, Role } from "@prisma/client";
import { prisma } from "../../config/database";
import { ApiError } from "../../utils/ApiError";
import { getManagedEvent } from "../events/event.access";
import { allocateDiscount, discountFor } from "./promo.rules";
import { CheckPromoInput, CreatePromoInput, UpdatePromoInput } from "./promo.schema";

// The shared client also fits this type, so the same code runs inside a transaction or outside one.
type Db = Prisma.TransactionClient;

const isUnique = (err: unknown) => err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002";

// One answer for every reason a code can't be used, so codes can't be guessed by watching the error change.
const NOT_VALID = "That promo code is not valid for these tickets";

// ---------------------------------------------------------------- seller side

export async function createPromo(userId: string, role: Role, eventId: string, input: CreatePromoInput) {
  await getManagedEvent(userId, role, eventId);
  try {
    return await prisma.promoCode.create({
      data: {
        eventId,
        code: input.code,
        percentOff: input.percentOff ?? null,
        amountOffCents: input.amountOffCents ?? null,
        maxUses: input.maxUses ?? null,
        perUserLimit: input.perUserLimit,
        startsAt: input.startsAt ? new Date(input.startsAt) : null,
        endsAt: input.endsAt ? new Date(input.endsAt) : null,
      },
    });
  } catch (err) {
    if (isUnique(err)) throw ApiError.conflict("This event already has a promo code with that name");
    throw err;
  }
}

export async function listPromos(userId: string, role: Role, eventId: string) {
  await getManagedEvent(userId, role, eventId);
  return await prisma.promoCode.findMany({ where: { eventId }, orderBy: { createdAt: "desc" }, take: 200 });
}

export async function updatePromo(userId: string, role: Role, eventId: string, promoId: string, input: UpdatePromoInput) {
  await getManagedEvent(userId, role, eventId);
  const promo = await prisma.promoCode.findFirst({ where: { id: promoId, eventId } });
  if (!promo) throw ApiError.notFound("Promo code not found");

  if (input.maxUses !== undefined && input.maxUses !== null && input.maxUses < promo.usedCount) {
    throw ApiError.badRequest(`Already used ${promo.usedCount} times. The limit cannot be lower than that`);
  }

  return await prisma.promoCode.update({
    where: { id: promoId },
    data: {
      ...(input.isActive !== undefined && { isActive: input.isActive }),
      ...(input.maxUses !== undefined && { maxUses: input.maxUses }),
      ...(input.perUserLimit !== undefined && { perUserLimit: input.perUserLimit }),
      ...(input.endsAt !== undefined && { endsAt: input.endsAt ? new Date(input.endsAt) : null }),
    },
  });
}

// A code that was never used is deleted. One that was used stays for the records and is switched off instead.
export async function removePromo(userId: string, role: Role, eventId: string, promoId: string) {
  await getManagedEvent(userId, role, eventId);
  const promo = await prisma.promoCode.findFirst({ where: { id: promoId, eventId }, select: { id: true } });
  if (!promo) throw ApiError.notFound("Promo code not found");

  const orders = await prisma.order.count({ where: { promoCodeId: promoId } });
  if (orders > 0) {
    await prisma.promoCode.update({ where: { id: promoId }, data: { isActive: false } });
    return { deleted: false, deactivated: true };
  }
  await prisma.promoCode.delete({ where: { id: promoId } });
  return { deleted: true, deactivated: false };
}

// ---------------------------------------------------------------- checking a code

interface Line {
  ticketTypeId: string;
  eventId: string;
  subtotalCents: number;
}

// Finds the code for the event in this order and checks every rule except the use limit, which is claimed atomically later.
async function findUsablePromo(db: Db, userId: string, code: string, lines: Line[], now: Date) {
  const eventIds = [...new Set(lines.map((l) => l.eventId))];
  const matches = await db.promoCode.findMany({ where: { code, eventId: { in: eventIds } } });

  if (matches.length === 0) throw ApiError.badRequest(NOT_VALID);
  if (matches.length > 1) throw ApiError.badRequest("That code exists for more than one event in this order. Buy one event at a time");

  const promo = matches[0];
  if (!promo.isActive) throw ApiError.badRequest(NOT_VALID);
  if (promo.startsAt && now < promo.startsAt) throw ApiError.badRequest("This promo code is not active yet");
  if (promo.endsAt && now > promo.endsAt) throw ApiError.badRequest("This promo code has expired");
  if (promo.maxUses !== null && promo.usedCount >= promo.maxUses) throw ApiError.badRequest("This promo code has been used up");

  if (promo.perUserLimit !== null) {
    const used = await db.order.count({
      where: { userId, promoCodeId: promo.id, status: { in: ["PENDING", "RESERVED", "PAID"] } },
    });
    if (used >= promo.perUserLimit) throw ApiError.badRequest("You have already used this promo code");
  }

  return promo;
}

// What a code would take off these lines. Writes nothing.
async function priceWithPromo(db: Db, userId: string, code: string, lines: Line[], currency: string, now: Date) {
  const promo = await findUsablePromo(db, userId, code, lines, now);
  const eligible = lines.filter((l) => l.eventId === promo.eventId);
  const eligibleTotal = eligible.reduce((sum, l) => sum + l.subtotalCents, 0);

  const discountCents = discountFor(promo, eligibleTotal, currency);
  if (discountCents <= 0) throw ApiError.badRequest(NOT_VALID);

  const shares = allocateDiscount(eligible.map((l) => l.subtotalCents), discountCents, currency);
  const byType = new Map<string, number>();
  eligible.forEach((l, i) => byType.set(l.ticketTypeId, (byType.get(l.ticketTypeId) ?? 0) + shares[i]));

  return { promo, discountCents, byType };
}

// Used inside the order transaction. Claims one use of the code in a single conditional UPDATE,
// so two buyers can never both take the last use.
export async function redeemPromo(
  tx: Prisma.TransactionClient,
  userId: string,
  code: string,
  lines: Line[],
  currency: string,
  now: Date
) {
  const priced = await priceWithPromo(tx, userId, code, lines, currency, now);

  const claimed = await tx.$executeRaw`
    UPDATE "PromoCode"
    SET "usedCount" = "usedCount" + 1
    WHERE "id" = ${priced.promo.id}
      AND "isActive" = true
      AND ("maxUses" IS NULL OR "usedCount" < "maxUses")`;
  if (claimed === 0) throw ApiError.badRequest("This promo code has been used up");

  return { promoCodeId: priced.promo.id, discountCents: priced.discountCents, byType: priced.byType };
}

// Gives the use back when an unpaid order is cancelled or expires.
export async function releasePromoUse(tx: Prisma.TransactionClient, orderId: string) {
  const order = await tx.order.findUnique({ where: { id: orderId }, select: { promoCodeId: true } });
  if (!order?.promoCodeId) return;
  await tx.$executeRaw`
    UPDATE "PromoCode" SET "usedCount" = GREATEST("usedCount" - 1, 0) WHERE "id" = ${order.promoCodeId}`;
}

// The buyer's preview at checkout: what the code takes off and what they would pay.
export async function checkPromo(userId: string, eventId: string, input: CheckPromoInput) {
  const types = await prisma.ticketType.findMany({
    where: { id: { in: input.items.map((i) => i.ticketTypeId) }, eventId },
    select: { id: true, priceCents: true, currency: true },
  });
  if (types.length !== new Set(input.items.map((i) => i.ticketTypeId)).size) throw ApiError.badRequest(NOT_VALID);

  const currency = types[0].currency;
  const lines: Line[] = input.items.map((i) => {
    const type = types.find((t) => t.id === i.ticketTypeId)!;
    return { ticketTypeId: i.ticketTypeId, eventId, subtotalCents: type.priceCents * i.quantity };
  });

  const priced = await priceWithPromo(prisma, userId, input.code, lines, currency, new Date());
  const subtotalCents = lines.reduce((sum, l) => sum + l.subtotalCents, 0);
  return {
    code: priced.promo.code,
    currency,
    subtotalCents,
    discountCents: priced.discountCents,
    totalCents: subtotalCents - priced.discountCents,
  };
}
// ==========================================
// END OF FILE: backend/src/modules/promos/promo.service.ts
// ==========================================