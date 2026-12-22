// ==========================================
// FILE: backend/src/modules/sellers/dashboard.rules.ts
// PURPOSE: Pure helpers for the organiser dashboard: the week windows, and how a number compares with the week before.
// ==========================================

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

// "This week" is the last 7 days up to now. "Last week" is the 7 days before that.
export function weekWindows(now: Date) {
  const thisWeekStart = new Date(now.getTime() - WEEK_MS);
  const lastWeekStart = new Date(now.getTime() - 2 * WEEK_MS);
  return { thisWeekStart, lastWeekStart };
}

export interface Trend {
  direction: "up" | "down" | "same" | "new"; // "new" means there was nothing last week to compare with
  percent: number | null; // a whole number, or null when "new" or "same"
}

// How this week compares with last week. Rounded to a whole percent.
export function trendOf(now: number, before: number): Trend {
  if (before === 0) return now === 0 ? { direction: "same", percent: null } : { direction: "new", percent: null };
  if (now === before) return { direction: "same", percent: null };
  const percent = Math.round(((now - before) / before) * 100);
  return { direction: percent > 0 ? "up" : "down", percent: Math.abs(percent) };
}
// ==========================================
// END OF FILE: backend/src/modules/sellers/dashboard.rules.ts
// ==========================================