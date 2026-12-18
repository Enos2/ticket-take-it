// ==========================================
// FILE: backend/src/modules/analytics/analytics.rules.ts
// PURPOSE: Pure helpers for sales analytics: Nairobi days, filling in days with no sales, and sell-through.
// ==========================================

// Kenya has no daylight saving, so Nairobi is always three hours ahead of UTC.
const NAIROBI_OFFSET_MS = 3 * 60 * 60 * 1000;

export interface DayRow {
  day: string; // YYYY-MM-DD in Nairobi time
  tickets: number;
  revenueCents: number;
  orders: number;
}

// The Nairobi calendar day a moment falls on, as YYYY-MM-DD.
export const nairobiDay = (date: Date): string => new Date(date.getTime() + NAIROBI_OFFSET_MS).toISOString().slice(0, 10);

export function addDays(day: string, amount: number): string {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + amount);
  return d.toISOString().slice(0, 10);
}

// A chart with missing days looks like sales jumped around, so days with no sales are added as zeros.
// Runs from the first sale to today, and shows at most the last `maxDays` days. `rows` must be sorted by day.
export function fillDays(rows: DayRow[], today: string, maxDays = 120): DayRow[] {
  if (rows.length === 0) return [];

  const last = rows[rows.length - 1].day > today ? rows[rows.length - 1].day : today;
  const earliest = addDays(last, -(maxDays - 1));
  const start = rows[0].day < earliest ? earliest : rows[0].day;

  const byDay = new Map(rows.map((r) => [r.day, r]));
  const filled: DayRow[] = [];
  for (let day = start; day <= last; day = addDays(day, 1)) {
    filled.push(byDay.get(day) ?? { day, tickets: 0, revenueCents: 0, orders: 0 });
  }
  return filled;
}

// Share of the capacity that has sold, as a percentage with one decimal, never above 100.
export const sellThroughPercent = (sold: number, capacity: number): number =>
  capacity <= 0 ? 0 : Math.min(100, Math.round((sold / capacity) * 1000) / 10);

// The currency most tickets are priced in. Revenue is added up in this one, so amounts in different currencies are never mixed.
export function mainCurrency(types: { currency: string; quantity: number }[]): string {
  const totals = new Map<string, number>();
  for (const t of types) totals.set(t.currency, (totals.get(t.currency) ?? 0) + t.quantity);
  let best = "KES";
  let bestTotal = -1;
  for (const [currency, total] of totals) {
    if (total > bestTotal) {
      best = currency;
      bestTotal = total;
    }
  }
  return best;
}
// ==========================================
// END OF FILE: backend/src/modules/analytics/analytics.rules.ts
// ==========================================