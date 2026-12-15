// ==========================================
// FILE: backend/src/modules/reviews/reviews.rules.ts
// PURPOSE: Pure helpers for reviews: the shown name and the rating summary.
// ==========================================

// "Amina Wanjiru" becomes "Amina W.", so reviews never show a full name.
export function displayName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "A guest";
  if (parts.length === 1) return parts[0];
  return `${parts[0]} ${parts[parts.length - 1][0].toUpperCase()}.`;
}

export interface RatingSummary {
  average: number | null; // one decimal, or null when there are no reviews
  count: number;
  distribution: Record<1 | 2 | 3 | 4 | 5, number>;
}

export function summarise(counts: { rating: number; count: number }[]): RatingSummary {
  const distribution: RatingSummary["distribution"] = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  let total = 0;
  let sum = 0;
  for (const { rating, count } of counts) {
    if (rating < 1 || rating > 5) continue;
    distribution[rating as 1 | 2 | 3 | 4 | 5] += count;
    total += count;
    sum += rating * count;
  }
  return { average: total === 0 ? null : Math.round((sum / total) * 10) / 10, count: total, distribution };
}
// ==========================================
// END OF FILE: backend/src/modules/reviews/reviews.rules.ts
// ==========================================