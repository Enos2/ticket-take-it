// ==========================================
// FILE: backend/src/modules/recommendations/recommendations.service.ts
// PURPOSE: "Events you might like": learns a person's taste from their tickets and favourites, and falls back to what is popular for new people.
// ==========================================
import { prisma } from "../../config/database";
import { activeTickets, liveNow, trendingEvents } from "../events/discovery.service";
import { withSellerRatings } from "../reviews/reviews.service";
import { Signal, buildAffinity, pickDiverse, scoreCandidate } from "./recommendations.rules";

const HOW_MANY = 8;
const CANDIDATE_POOL = 150;
const TICKET_WEIGHT = 3; // buying a ticket says more than saving an event
const FAVORITE_WEIGHT = 2;

const tasteFields = { id: true, category: true, city: true, sellerId: true } as const;

export async function recommendedFor(userId: string) {
  const now = new Date();

  const [tickets, favorites] = await Promise.all([
    prisma.ticket.findMany({
      where: { userId, status: { not: "VOID" } },
      orderBy: { createdAt: "desc" },
      take: 200,
      select: { event: { select: tasteFields } },
    }),
    prisma.favorite.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 100,
      select: { event: { select: tasteFields } },
    }),
  ]);

  // Each event counts once, however many tickets were bought. A ticket outweighs a favourite for the same event.
  const interest = new Map<string, Signal>();
  for (const f of favorites) interest.set(f.event.id, { ...f.event, weight: FAVORITE_WEIGHT });
  for (const t of tickets) interest.set(t.event.id, { ...t.event, weight: TICKET_WEIGHT });

  // Nothing known about this person yet: show what is popular.
  if (interest.size === 0) return { reason: "popular" as const, items: await trendingEvents() };

  const affinity = buildAffinity([...interest.values()]);

  // Only events that are on sale and not sold out, and not ones the person already has or saved.
  const events = await prisma.event.findMany({
    where: { ...liveNow(), status: "PUBLISHED", id: { notIn: [...interest.keys()] } },
    include: { ticketTypes: activeTickets, _count: { select: { tickets: true } } },
    orderBy: { startsAt: "asc" },
    take: CANDIDATE_POOL,
  });

  const scored = events.map((event) =>
    scoreCandidate(
      { id: event.id, category: event.category, city: event.city, sellerId: event.sellerId, startsAt: event.startsAt, sold: event._count.tickets },
      affinity,
      now
    )
  );

  // Events that only match on popularity are no recommendation, so a person whose taste matches nothing gets the popular list.
  const fitting = scored.filter((s) => s.fits);
  if (fitting.length === 0) return { reason: "popular" as const, items: await trendingEvents() };

  const byId = new Map(events.map((e) => [e.id, e]));
  const picked = pickDiverse(fitting, HOW_MANY)
    .map((s) => byId.get(s.candidate.id))
    .filter((e): e is NonNullable<typeof e> => e !== undefined)
    .map(({ _count, ...event }) => {
      void _count;
      return event;
    });

  return { reason: "personalised" as const, items: await withSellerRatings(picked) };
}
// ==========================================
// END OF FILE: backend/src/modules/recommendations/recommendations.service.ts
// ==========================================