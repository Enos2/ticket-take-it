// ==========================================
// FILE: frontend/src/lib/eventTiming.ts
// PURPOSE: A short label for how soon an event is, counted in Nairobi calendar days.
// ==========================================

const DAY_MS = 24 * 60 * 60 * 1000;
const NAIROBI_OFFSET_MS = 3 * 60 * 60 * 1000; // UTC+3 all year

const dayNumber = (time: number) => Math.floor((time + NAIROBI_OFFSET_MS) / DAY_MS);

// Returns null when the event has ended or is more than two weeks away.
export function eventTiming(startsAt: string, endsAt: string, now = Date.now()): string | null {
  const start = new Date(startsAt).getTime();
  if (now >= new Date(endsAt).getTime()) return null;
  if (now >= start) return "Happening now";

  const days = dayNumber(start) - dayNumber(now);
  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  return days <= 14 ? `In ${days} days` : null;
}
// ==========================================
// END OF FILE: frontend/src/lib/eventTiming.ts
// ==========================================