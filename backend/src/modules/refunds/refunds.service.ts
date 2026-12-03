// ==========================================
// FILE: backend/src/modules/refunds/refunds.service.ts
// PURPOSE: Buyer refunds: instant when the organiser allows it, otherwise a request the organiser approves or declines.
// ==========================================
import { Prisma, Role } from "@prisma/client";
import { prisma } from "../../config/database";
import { ApiError } from "../../utils/ApiError";
import { background } from "../../utils/background";
import { getManagedEvent } from "../events/event.access";
import { refundOrder } from "../payments/refund.service";
import { notifyRefundDeclined, notifyRefundRequested } from "./refunds.notifications";
import { evaluateRefund } from "./refundRules";
import type { RefundDecisionInput, RefundSettingsInput, RequestRefundInput } from "./refunds.schema";

// Everything the rules need to know about one order.
const orderFactsSelect = {
  id: true,
  reference: true,
  userId: true,
  status: true,
  isComp: true,
  isResale: true,
  totalCents: true,
  currency: true,
  tickets: { select: { status: true, userId: true } },
  items: {
    select: {
      ticketType: { select: { event: { select: { id: true, title: true, status: true, startsAt: true, selfRefundHours: true } } } },
    },
  },
} satisfies Prisma.OrderSelect;

type OrderFacts = Prisma.OrderGetPayload<{ select: typeof orderFactsSelect }>;

async function loadOrder(orderId: string): Promise<OrderFacts> {
  const order = await prisma.order.findUnique({ where: { id: orderId }, select: orderFactsSelect });
  if (!order) throw ApiError.notFound("Order not found");
  return order;
}

// One order can hold tickets for several events.
function eventsOf(order: OrderFacts) {
  const byId = new Map(order.items.map((i) => [i.ticketType.event.id, i.ticketType.event]));
  return [...byId.values()];
}

const verdictOf = (order: OrderFacts) => evaluateRefund(order, order.tickets, eventsOf(order), new Date());

// ---------------------------------------------------------------- the buyer's side

// What the buyer can do about an order, and the state of any request they already made.
export async function getRefundOptions(userId: string, orderId: string) {
  const order = await loadOrder(orderId);
  // "Missing" and "not yours" look the same, so order ids can't be probed.
  if (order.userId !== userId) throw ApiError.notFound("Order not found");

  const latest = await prisma.refundRequest.findFirst({
    where: { orderId, userId },
    orderBy: { createdAt: "desc" },
    select: { id: true, status: true, reason: true, decisionNote: true, createdAt: true, decidedAt: true },
  });

  return { verdict: verdictOf(order), request: latest };
}

export async function requestRefund(userId: string, orderId: string, input: RequestRefundInput) {
  const order = await loadOrder(orderId);
  if (order.userId !== userId) throw ApiError.notFound("Order not found");

  const verdict = verdictOf(order);
  if (verdict.mode === "NONE") throw ApiError.badRequest(verdict.reason);

  // The organiser allows it: refund straight away, exactly like an admin refund (tickets void, money goes back, ledger reversed).
  if (verdict.mode === "AUTOMATIC") {
    const result = await refundOrder(userId, orderId, input.reason?.trim() || "Cancelled by the buyer");
    return { mode: "REFUNDED" as const, manualRefundRequired: result.manualRefundRequired };
  }

  // Otherwise the organiser decides, so they need a reason to read.
  const reason = input.reason?.trim() ?? "";
  if (reason.length < 5) throw ApiError.badRequest("Tell the organiser why you need a refund");

  try {
    const created = await prisma.refundRequest.create({
      data: { orderId, userId, eventId: eventsOf(order)[0].id, reason },
      select: { id: true },
    });
    background(notifyRefundRequested(created.id), "refund request email");
    return { mode: "REQUESTED" as const, requestId: created.id };
  } catch (err) {
    // The unique index allows only one open request per order.
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      throw ApiError.conflict("You already asked for a refund for this order. The organiser has not answered yet.");
    }
    throw err;
  }
}

export async function myRequests(userId: string) {
  return await prisma.refundRequest.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: 50,
    select: {
      id: true,
      status: true,
      reason: true,
      decisionNote: true,
      createdAt: true,
      decidedAt: true,
      order: { select: { id: true, reference: true, totalCents: true, currency: true } },
      event: { select: { title: true, slug: true } },
    },
  });
}

export async function cancelRequest(userId: string, requestId: string) {
  const cancelled = await prisma.refundRequest.updateMany({
    where: { id: requestId, userId, status: "PENDING" },
    data: { status: "CANCELLED", decidedAt: new Date() },
  });
  if (cancelled.count === 0) throw ApiError.notFound("No open request found");
}

// ---------------------------------------------------------------- the organiser's side

export async function getEventRefunds(userId: string, role: Role, eventId: string) {
  const event = await getManagedEvent(userId, role, eventId);

  const requests = await prisma.refundRequest.findMany({
    where: { eventId },
    orderBy: [{ createdAt: "desc" }],
    take: 100,
    select: {
      id: true,
      status: true,
      reason: true,
      decisionNote: true,
      createdAt: true,
      decidedAt: true,
      user: { select: { fullName: true, email: true } },
      order: { select: { reference: true, totalCents: true, currency: true, status: true } },
    },
  });

  // Open requests first.
  requests.sort((a, b) => Number(b.status === "PENDING") - Number(a.status === "PENDING"));

  return { selfRefundHours: event.selfRefundHours, requests };
}

export async function updateRefundSettings(userId: string, role: Role, eventId: string, input: RefundSettingsInput) {
  const event = await getManagedEvent(userId, role, eventId);
  if (event.status === "CANCELLED" || event.status === "COMPLETED" || event.endsAt < new Date()) {
    throw ApiError.badRequest("Refund settings cannot be changed on an event that has ended or been cancelled");
  }

  await prisma.event.update({ where: { id: eventId }, data: { selfRefundHours: input.selfRefundHours } });
  return await getEventRefunds(userId, role, eventId);
}

export async function decideRequest(userId: string, role: Role, requestId: string, input: RefundDecisionInput) {
  const request = await prisma.refundRequest.findUnique({
    where: { id: requestId },
    select: { id: true, status: true, orderId: true, eventId: true },
  });
  if (!request) throw ApiError.notFound("Request not found");

  // Only the organiser of that event (or an admin) can decide.
  await getManagedEvent(userId, role, request.eventId);
  if (request.status !== "PENDING") throw ApiError.conflict("This request was already answered");

  const note = input.note?.trim() || null;
  const now = new Date();

  if (input.decision === "DECLINE") {
    const declined = await prisma.refundRequest.updateMany({
      where: { id: requestId, status: "PENDING" },
      data: { status: "DECLINED", decidedById: userId, decidedAt: now, decisionNote: note },
    });
    if (declined.count === 0) throw ApiError.conflict("This request was already answered");
    background(notifyRefundDeclined(requestId), "refund declined email");
    return { status: "DECLINED" as const };
  }

  // APPROVE: check the order can still be refunded (a ticket may have been used since the request).
  const order = await loadOrder(request.orderId);
  const verdict = verdictOf(order);
  if (verdict.mode === "NONE") throw ApiError.conflict(`This order can no longer be refunded: ${verdict.reason}`);

  const claimed = await prisma.refundRequest.updateMany({
    where: { id: requestId, status: "PENDING" },
    data: { status: "APPROVED", decidedById: userId, decidedAt: now, decisionNote: note },
  });
  if (claimed.count === 0) throw ApiError.conflict("This request was already answered");

  try {
    const result = await refundOrder(userId, request.orderId, note ? `Approved by the organiser: ${note}` : "Approved by the organiser");
    return { status: "APPROVED" as const, manualRefundRequired: result.manualRefundRequired };
  } catch (err) {
    // The refund did not happen, so the request goes back to waiting for an answer.
    await prisma.refundRequest.updateMany({
      where: { id: requestId, status: "APPROVED" },
      data: { status: "PENDING", decidedById: null, decidedAt: null, decisionNote: null },
    });
    throw err;
  }
}
// ==========================================
// END OF FILE: backend/src/modules/refunds/refunds.service.ts
// ==========================================