// ==========================================
// FILE: backend/src/modules/refunds/refundRules.ts
// PURPOSE: The pure rules for when a buyer can refund an order themselves, and when they can only ask the organiser.
// ==========================================
import { EventStatus, OrderStatus, TicketStatus } from "@prisma/client";

export interface RefundOrderFacts {
  status: OrderStatus;
  userId: string; // the buyer
  isComp: boolean;
  isResale: boolean;
  totalCents: number;
}

export interface RefundTicketFacts {
  status: TicketStatus;
  userId: string; // who holds the ticket now
}

export interface RefundEventFacts {
  id: string;
  status: EventStatus;
  startsAt: Date;
  selfRefundHours: number | null; // the organiser lets buyers refund until this many hours before the start. Empty means not allowed
}

export type RefundVerdict =
  | { mode: "AUTOMATIC"; deadline: Date } // the buyer can refund right now, without asking anyone
  | { mode: "REQUEST"; reason: string } // the buyer can ask, and the organiser decides
  | { mode: "NONE"; reason: string }; // not possible here

const HOUR_MS = 60 * 60 * 1000;

export function evaluateRefund(
  order: RefundOrderFacts,
  tickets: RefundTicketFacts[],
  events: RefundEventFacts[],
  now: Date
): RefundVerdict {
  if (order.status !== "PAID") return { mode: "NONE", reason: "Only paid orders can be refunded" };
  if (order.isResale) return { mode: "NONE", reason: "A ticket bought from another fan cannot be refunded here. Please contact us." };
  if (order.isComp || order.totalCents <= 0) return { mode: "NONE", reason: "Free tickets cannot be refunded" };
  if (tickets.length === 0) return { mode: "NONE", reason: "There are no tickets to refund" };

  // A refund cancels every ticket of the order, so none of them may be in someone else's hands or already used.
  if (tickets.some((t) => t.userId !== order.userId)) {
    return { mode: "NONE", reason: "Some tickets from this order were given to other people, so it cannot be refunded here" };
  }
  if (tickets.some((t) => t.status === "USED")) return { mode: "NONE", reason: "A ticket from this order was already used" };
  if (tickets.some((t) => t.status === "VOID")) return { mode: "NONE", reason: "Some tickets from this order were already cancelled" };

  if (events.length === 0) return { mode: "NONE", reason: "This order has no event" };
  if (events.some((e) => e.status !== "PUBLISHED" && e.status !== "SOLD_OUT")) {
    return { mode: "NONE", reason: "This event is not on sale any more. Please contact us." };
  }
  if (events.some((e) => e.startsAt <= now)) return { mode: "NONE", reason: "The event has already started" };

  // Automatic: every event in the order lets buyers refund themselves, and each deadline is still ahead.
  const deadlines = events.map((e) => (e.selfRefundHours === null ? null : new Date(e.startsAt.getTime() - e.selfRefundHours * HOUR_MS)));
  if (deadlines.every((d): d is Date => d !== null && d > now)) {
    return { mode: "AUTOMATIC", deadline: new Date(Math.min(...deadlines.map((d) => d.getTime()))) };
  }

  // Otherwise the buyer can ask. The organiser can only be asked about one event at a time.
  if (events.length > 1) return { mode: "NONE", reason: "This order has tickets for several events. Please contact us." };

  const hours = events[0].selfRefundHours;
  return {
    mode: "REQUEST",
    reason:
      hours === null
        ? "The organiser has not turned on automatic refunds for this event. You can ask them for a refund."
        : `Automatic refunds for this event closed ${hours} hours before it starts. You can still ask the organiser for a refund.`,
  };
}
// ==========================================
// END OF FILE: backend/src/modules/refunds/refundRules.ts
// ==========================================