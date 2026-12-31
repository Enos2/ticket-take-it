/*
PROJECT: Ticket Take It
PATH: frontend/src/components/EventCard.tsx
STATUS: Cinematic 2.0 — Event discovery card
PURPOSE: Present each event as a polished, image-led discovery card.
DETAILED EXPLANATION:
Preserves event links, pricing labels, sold-out status, event timing,
Nairobi date formatting, organiser ratings and favourite functionality.
Uses the existing HeartButton and Badge components.
*/

import { Link } from "react-router-dom";
import {
  CalendarDays,
  MapPin,
  Star,
  ArrowUpRight,
  Ticket,
} from "lucide-react";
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

  const part = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat("en-KE", {
      timeZone: "Africa/Nairobi",
      ...options,
    }).format(start);

  return (
    <article className="group relative flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border border-line bg-panel transition-all duration-300 hover:-translate-y-1 hover:border-brand/45 hover:shadow-xl hover:shadow-black/20">
      <Link
        to={`/events/${event.slug}`}
        aria-label={`View event: ${event.title}`}
        className="flex h-full flex-col"
      >
        <div className="relative aspect-16/10 overflow-hidden bg-panel-2">
          {event.bannerUrl ? (
            <img
              src={event.bannerUrl}
              alt=""
              loading="lazy"
              className="absolute inset-0 size-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
            />
          ) : (
            <div
              aria-hidden="true"
              className="absolute inset-0 flex items-center justify-center bg-[radial-gradient(ellipse_at_25%_20%,rgba(255,96,61,0.24),transparent_48%),linear-gradient(145deg,#26313B_0%,#171B24_60%,#0B0D12_100%)]"
            >
              <Ticket className="size-12 text-brand/60" />
            </div>
          )}

          <div
            aria-hidden="true"
            className="absolute inset-0 bg-linear-to-t from-black/55 via-transparent to-black/10"
          />

          <div className="absolute top-3 left-3">
            <Badge tone={pricing.soldOut ? "brand" : "gold"}>
              {pricing.label}
            </Badge>
          </div>

          {timing ? (
            <p className="absolute bottom-3 left-3 rounded-full border border-white/15 bg-black/65 px-3 py-1.5 text-[11px] font-bold text-white backdrop-blur-md">
              {timing}
            </p>
          ) : null}

          <span className="absolute right-3 bottom-3 flex size-9 translate-y-2 items-center justify-center rounded-full border border-white/20 bg-black/45 text-white opacity-0 backdrop-blur-md transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
            <ArrowUpRight className="size-4" aria-hidden="true" />
          </span>
        </div>

        <div className="flex flex-1 gap-4 p-4 sm:p-5">
          <div
            className="flex w-12 shrink-0 flex-col items-center justify-start border-r border-line pr-3 pt-1 text-center"
            aria-label={part({ month: "long" }) + " " + part({ day: "numeric" })}
          >
            <span className="text-[10px] font-extrabold tracking-[0.12em] text-brand uppercase">
              {part({ month: "short" })}
            </span>
            <span className="mt-1 text-3xl leading-none font-black tracking-tight text-fg">
              {part({ day: "numeric" })}
            </span>
          </div>

          <div className="min-w-0 flex-1">
            <p className="mb-2 text-[10px] font-bold tracking-[0.16em] text-brand uppercase">
              {CATEGORY_LABEL[event.category] ?? event.category}
            </p>

            <h3 className="line-clamp-2 min-h-13 text-base leading-snug font-extrabold text-fg transition-colors group-hover:text-brand sm:text-lg">
              {event.title}
            </h3>

            <ul className="mt-4 space-y-2.5 text-xs leading-relaxed text-muted sm:text-sm">
              <li className="flex min-w-0 items-start gap-2.5">
                <CalendarDays
                  className="mt-0.5 size-4 shrink-0 text-brand"
                  aria-hidden="true"
                />
                <span className="min-w-0">{formatDateTime(event.startsAt)}</span>
              </li>

              <li className="flex min-w-0 items-start gap-2.5">
                <MapPin
                  className="mt-0.5 size-4 shrink-0 text-brand"
                  aria-hidden="true"
                />
                <span className="line-clamp-1 min-w-0">
                  {event.venue}, {event.city}
                </span>
              </li>

              {event.sellerRating ? (
                <li className="flex min-w-0 items-start gap-2.5">
                  <Star
                    className="mt-0.5 size-4 shrink-0 fill-brand text-brand"
                    aria-hidden="true"
                  />
                  <span className="min-w-0">
                    <span className="sr-only">Organiser rating: </span>
                    {event.sellerRating.average.toFixed(1)}
                    <span className="ml-1 text-muted/75">
                      ({event.sellerRating.count} ratings)
                    </span>
                  </span>
                </li>
              ) : null}
            </ul>
          </div>
        </div>

        <div className="mx-4 flex items-center justify-between gap-3 border-t border-line py-4 sm:mx-5">
          <span className="text-[10px] font-bold tracking-[0.13em] text-muted uppercase">
            {pricing.soldOut ? "Availability" : "Ticket access"}
          </span>
          <span className="text-xs font-bold text-brand transition-colors group-hover:text-white">
            {pricing.soldOut ? "View event" : "Explore tickets"}
            <ArrowUpRight
              className="ml-1 inline size-3.5"
              aria-hidden="true"
            />
          </span>
        </div>
      </Link>

      <div className="absolute top-3 right-3 z-10">
        <HeartButton eventId={event.id} title={event.title} />
      </div>
    </article>
  );
}

/* End of file */