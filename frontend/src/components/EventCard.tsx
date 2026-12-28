// ==========================================
// FILE: frontend/src/components/EventCard.tsx
// PURPOSE: One event in the events grid: banner, date block, details and a heart to save it.
// ==========================================
import { Link } from "react-router-dom";
import { CalendarDays, MapPin, Star } from "lucide-react";
import { CATEGORY_LABEL } from "../lib/categories";
import { eventPricing } from "../lib/events";
import { eventTiming } from "../lib/eventTiming";
import { formatDateTime } from "../lib/format";
import type { EventSummary } from "../lib/types";
import HeartButton from "./HeartButton";
import Badge from "./ui/Badge";

export default function EventCard({ event }: { event: EventSummary }) {
  const pricing = eventPricing(event);
  const timing = eventTiming(event.startsAt, event.endsAt);
  const start = new Date(event.startsAt);
  const part = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-KE", { timeZone: "Africa/Nairobi", ...options }).format(start);

  return (
    // The heart is a sibling of the link, because a button can't sit inside a link.
    <div className="group relative">
      <Link
        to={`/events/${event.slug}`}
        className="flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-panel transition-colors hover:border-gold/60"
      >
        <div className="relative aspect-video overflow-hidden bg-panel-2">
          {event.bannerUrl ? (
            <img
              src={event.bannerUrl}
              alt=""
              loading="lazy"
              className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
          ) : (
            <div className="flex size-full items-center justify-center bg-[radial-gradient(circle_at_30%_20%,rgba(var(--glow-a),0.35),transparent_60%),radial-gradient(circle_at_80%_80%,rgba(var(--glow-b),0.25),transparent_55%)]">
              <CalendarDays className="size-10 text-gold/70" aria-hidden="true" />
            </div>
          )}
          <div className="absolute top-3 left-3">
            <Badge tone={pricing.soldOut ? "brand" : "gold"}>{pricing.label}</Badge>
          </div>
          {timing ? (
            <p className="absolute bottom-3 left-3 rounded-full bg-black/80 px-3 py-1 text-xs font-semibold text-white">{timing}</p>
          ) : null}
        </div>

        <div className="flex flex-1 gap-4 p-5">
          <div className="w-12 shrink-0 text-center" aria-hidden="true">
            <p className="text-xs font-bold text-brand uppercase">{part({ month: "short" })}</p>
            <p className="text-3xl leading-none font-extrabold text-fg">{part({ day: "numeric" })}</p>
          </div>
          <div className="min-w-0 flex-1">
            <p className="mb-1 text-xs font-semibold tracking-widest text-gold uppercase">{CATEGORY_LABEL[event.category] ?? event.category}</p>
            <h3 className="line-clamp-2 text-lg leading-snug font-bold text-fg">{event.title}</h3>
            <ul className="mt-3 space-y-1.5 text-sm text-muted">
              <li className="flex items-start gap-2">
                <CalendarDays className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden="true" />
                <span>{formatDateTime(event.startsAt)}</span>
              </li>
              <li className="flex items-start gap-2">
                <MapPin className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden="true" />
                <span className="line-clamp-1">
                  {event.venue}, {event.city}
                </span>
              </li>
              {event.sellerRating ? (
                <li className="flex items-start gap-2">
                  <Star className="mt-0.5 size-4 shrink-0 fill-gold text-gold" aria-hidden="true" />
                  <span>
                    <span className="sr-only">Organiser rating: </span>
                    {event.sellerRating.average.toFixed(1)} organiser rating ({event.sellerRating.count})
                  </span>
                </li>
              ) : null}
            </ul>
          </div>
        </div>
      </Link>

      <div className="absolute top-3 right-3">
        <HeartButton eventId={event.id} title={event.title} />
      </div>
    </div>
  );
}
// ==========================================
// END OF FILE: frontend/src/components/EventCard.tsx
// ==========================================
