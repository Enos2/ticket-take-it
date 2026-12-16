// ==========================================
// FILE: backend/src/modules/recommendations/recommendations.rules.ts
// PURPOSE: Pure scoring for "events you might like": what a person's past tickets and favourites say about their taste, and how well an event fits.
// ==========================================

// One past event the person showed interest in, with how strong the interest was.
export interface Signal {
  category: string;
  city: string;
  sellerId: string;
  weight: number;
}

export interface Affinity {
  categories: Map<string, number>;
  cities: Map<string, number>;
  sellers: Map<string, number>;
}

export interface Candidate {
  id: string;
  category: string;
  city: string;
  sellerId: string;
  startsAt: Date;
  sold: number; // tickets sold so far
}

const DAY_MS = 24 * 60 * 60 * 1000;

function add(map: Map<string, number>, key: string, weight: number) {
  map.set(key, (map.get(key) ?? 0) + weight);
}

// Adds up the weights per category, city and organiser. "Other" says nothing about taste, so it is skipped.
export function buildAffinity(signals: Signal[]): Affinity {
  const affinity: Affinity = { categories: new Map(), cities: new Map(), sellers: new Map() };
  for (const s of signals) {
    if (s.category !== "OTHER") add(affinity.categories, s.category, s.weight);
    add(affinity.cities, s.city.trim().toLowerCase(), s.weight);
    add(affinity.sellers, s.sellerId, s.weight);
  }
  return affinity;
}

// 0 to 1: how this key compares with the person's strongest one.
function share(map: Map<string, number>, key: string): number {
  const max = Math.max(0, ...map.values());
  return max === 0 ? 0 : (map.get(key) ?? 0) / max;
}

export interface Scored {
  candidate: Candidate;
  score: number;
  fits: boolean; // matches something the person showed interest in, as opposed to being here only for popularity
}

export function scoreCandidate(c: Candidate, affinity: Affinity, now: Date): Scored {
  const category = c.category === "OTHER" ? 0 : share(affinity.categories, c.category);
  const city = share(affinity.cities, c.city.trim().toLowerCase());
  const seller = share(affinity.sellers, c.sellerId);

  const popularity = Math.min(1, c.sold / 50) * 0.5;
  const daysAway = (c.startsAt.getTime() - now.getTime()) / DAY_MS;
  const soon = daysAway <= 14 ? 0.3 : daysAway <= 60 ? 0.1 : 0;

  return {
    candidate: c,
    score: category * 3 + city * 2 + seller * 2 + popularity + soon,
    fits: category > 0 || city > 0 || seller > 0,
  };
}

// The best `limit` events, but no organiser fills more than `perSellerCap` places, so one busy organiser cannot take over the list.
export function pickDiverse(scored: Scored[], limit: number, perSellerCap = 2): Scored[] {
  const ordered = [...scored].sort((a, b) => b.score - a.score || a.candidate.startsAt.getTime() - b.candidate.startsAt.getTime());
  const perSeller = new Map<string, number>();
  const picked: Scored[] = [];

  for (const item of ordered) {
    if (picked.length >= limit) break;
    const used = perSeller.get(item.candidate.sellerId) ?? 0;
    if (used >= perSellerCap) continue;
    perSeller.set(item.candidate.sellerId, used + 1);
    picked.push(item);
  }
  return picked;
}
// ==========================================
// END OF FILE: backend/src/modules/recommendations/recommendations.rules.ts
// ==========================================