// ==========================================
// FILE: frontend/src/lib/promos.ts
// PURPOSE: Types and labels for promo codes.
// ==========================================
import { formatMoney } from "./format";

export interface PromoCode {
  id: string;
  code: string;
  percentOff: number | null;
  amountOffCents: number | null;
  maxUses: number | null;
  usedCount: number;
  perUserLimit: number | null;
  startsAt: string | null;
  endsAt: string | null;
  isActive: boolean;
  createdAt: string;
}

export interface CreatePromoPayload {
  code: string;
  percentOff?: number;
  amountOffCents?: number;
  maxUses?: number;
  perUserLimit: number | null;
  startsAt?: string;
  endsAt?: string;
}

export interface UpdatePromoPayload {
  isActive?: boolean;
}

// What a code would take off at checkout. Nothing is used up by checking.
export interface PromoCheck {
  code: string;
  currency: string;
  subtotalCents: number;
  discountCents: number;
  totalCents: number;
}

export type PromoState = "on" | "off" | "upcoming" | "expired" | "used-up";

export function promoState(promo: PromoCode, now = new Date()): PromoState {
  if (!promo.isActive) return "off";
  if (promo.startsAt && new Date(promo.startsAt) > now) return "upcoming";
  if (promo.endsAt && new Date(promo.endsAt) < now) return "expired";
  if (promo.maxUses !== null && promo.usedCount >= promo.maxUses) return "used-up";
  return "on";
}

export const PROMO_STATE_LABEL: Record<PromoState, string> = {
  on: "Active",
  off: "Switched off",
  upcoming: "Not started",
  expired: "Expired",
  "used-up": "Used up",
};

// "25% off" or "KES 500 off".
export function promoValueLabel(promo: Pick<PromoCode, "percentOff" | "amountOffCents">, currency: string): string {
  if (promo.percentOff !== null) return `${promo.percentOff}% off`;
  return `${formatMoney(promo.amountOffCents ?? 0, currency)} off`;
}
// ==========================================
// END OF FILE: frontend/src/lib/promos.ts
// ==========================================