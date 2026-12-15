// ==========================================
// FILE: backend/src/modules/promos/promo.rules.ts
// PURPOSE: Pure maths for promo codes: how much a code takes off, and how that discount is shared across order lines.
// ==========================================

// The smallest amount a price can change by. M-Pesa only takes whole shillings, so KES moves in steps of 100 cents.
export const currencyUnit = (currency: string): number => (currency === "KES" ? 100 : 1);

export interface PromoValue {
  percentOff: number | null;
  amountOffCents: number | null;
}

// How much the code takes off the eligible total. Always rounded DOWN to the currency unit and never more than the total.
export function discountFor(promo: PromoValue, eligibleCents: number, currency: string): number {
  if (eligibleCents <= 0) return 0;
  const unit = currencyUnit(currency);

  let raw = 0;
  if (promo.percentOff !== null) raw = Math.floor((eligibleCents * promo.percentOff) / 100);
  else if (promo.amountOffCents !== null) raw = promo.amountOffCents;

  const capped = Math.min(raw, eligibleCents);
  return Math.floor(capped / unit) * unit;
}

// Shares a discount across lines in proportion to what each line costs.
// Every share is a multiple of the currency unit, no line goes below zero, and the shares add up to exactly the discount.
export function allocateDiscount(subtotals: number[], discountCents: number, currency: string): number[] {
  const unit = currencyUnit(currency);
  const total = subtotals.reduce((sum, s) => sum + s, 0);
  if (discountCents <= 0 || total <= 0) return subtotals.map(() => 0);

  const wanted = Math.min(discountCents, total);
  const shares = subtotals.map((s) => Math.floor((wanted * s) / total / unit) * unit);
  let left = wanted - shares.reduce((sum, s) => sum + s, 0);

  // Rounding left a little over. Hand it out in whole units to the lines with the most room.
  while (left > 0) {
    let best = -1;
    let bestRoom = 0;
    for (let i = 0; i < subtotals.length; i++) {
      const room = subtotals[i] - shares[i];
      if (room > bestRoom) {
        best = i;
        bestRoom = room;
      }
    }
    if (best === -1) break;
    const step = Math.min(left, bestRoom);
    shares[best] += step;
    left -= step;
  }
  return shares;
}
// ==========================================
// END OF FILE: backend/src/modules/promos/promo.rules.ts
// ==========================================