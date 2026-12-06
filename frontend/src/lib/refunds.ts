// ==========================================
// FILE: frontend/src/lib/refunds.ts
// PURPOSE: Types for buyer refunds, refund requests and the organiser's refund settings.
// ==========================================

export type RefundRequestStatus = "PENDING" | "APPROVED" | "DECLINED" | "CANCELLED";

export const REFUND_STATUS_LABEL: Record<RefundRequestStatus, string> = {
  PENDING: "Waiting for an answer",
  APPROVED: "Approved and refunded",
  DECLINED: "Declined",
  CANCELLED: "Withdrawn",
};

// What a buyer can do about an order.
export type RefundVerdict =
  | { mode: "AUTOMATIC"; deadline: string } // refund right now, until this moment
  | { mode: "REQUEST"; reason: string } // ask the organiser, who decides
  | { mode: "NONE"; reason: string }; // not possible, and why

export interface MyRefundRequest {
  id: string;
  status: RefundRequestStatus;
  reason: string;
  decisionNote: string | null;
  createdAt: string;
  decidedAt: string | null;
}

export interface RefundOptions {
  verdict: RefundVerdict;
  request: MyRefundRequest | null; // the latest request for this order, if any
}

export type RequestRefundResult =
  | { mode: "REFUNDED"; manualRefundRequired: boolean }
  | { mode: "REQUESTED"; requestId: string };

// ---- the organiser's side ----

export interface OrganiserRefundRequest {
  id: string;
  status: RefundRequestStatus;
  reason: string;
  decisionNote: string | null;
  createdAt: string;
  decidedAt: string | null;
  user: { fullName: string; email: string };
  order: { reference: string; totalCents: number; currency: string; status: string };
}

export interface EventRefunds {
  selfRefundHours: number | null; // empty means buyers must ask
  requests: OrganiserRefundRequest[];
}

export interface RefundSettingsPayload {
  selfRefundHours: number | null;
}

export interface RefundDecisionPayload {
  decision: "APPROVE" | "DECLINE";
  note?: string;
}

export interface RefundDecisionResult {
  status: "APPROVED" | "DECLINED";
  manualRefundRequired?: boolean;
}
// ==========================================
// END OF FILE: frontend/src/lib/refunds.ts
// ==========================================