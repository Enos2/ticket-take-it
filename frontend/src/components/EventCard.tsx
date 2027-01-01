
/*
 * PROJECT: Ticket Take It
 * PATH: frontend/src/components/EventCard.tsx
 * STATUS: Pure-contrast event card redesign
 * PURPOSE: Present events in a consistent, image-led discovery card.
 * DETAILED EXPLANATION:
 * - Preserves event routes, pricing labels and sold-out status.
 * - Preserves Nairobi date formatting, event timing and organiser ratings.
 * - Preserves the existing favourite control.
 * - Keeps uploaded event photography natural and unfiltered.
 * - Replaces gradient placeholders and blended card surfaces.
 * - Uses pure black, white and electric orange.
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
    <article className="group relative flex h-full min-w-0 flex-col overflow-hidden border border-white/15 bg-black transition-colors duration-200 hover:border-[#FF5A1F]">
      <Link
        to={`/events/${event.slug}`}
        aria-label={`View event: ${event.title}`}
        className="flex h-full flex-col"
      >
        <div className="relative aspect-16/10 overflow-hidden border-b border-white/10 bg-black">
          {event.bannerUrl ? (
            <img
              src={event.bannerUrl}
              alt=""
              loading="lazy"
              className="absolute inset-0 size-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
            />
          ) : (
            <div
              aria-hidden="true"
              className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black"
            >
              <Ticket className="size-12 text-[#FF5A1F]" />
              <span className="text-[10px] font-black uppercase tracking-[0.2em] text-white/40">
                Ticket Take It
              </span>
            </div>
          )}

          <div className="absolute left-3 top-3">
            <Badge tone={pricing.soldOut ? "brand" : "gold"}>
              {pricing.label}
            </Badge>
          </div>

          {timing ? (
            <p className="absolute bottom-3 left-3 border border-white/25 bg-black px-3 py-1.5 text-[11px] font-bold text-white">
              {timing}
            </p>
          ) : null}

          <span className="absolute bottom-3 right-3 flex size-9 items-center justify-center border border-white/40 bg-black text-white transition-colors group-hover:border-[#FF5A1F] group-hover:text-[#FF5A1F]">
            <ArrowUpRight className="size-4" aria-hidden="true" />
          </span>
        </div>

        <div className="flex flex-1 gap-4 p-4 sm:p-5">
          <div
            className="flex w-12 shrink-0 flex-col items-center justify-start border-r border-white/15 pr-3 pt-1 text-center"
            aria-label={part({ month: "long" }) + " " + part({ day: "numeric" })}
          >
            <span className="text-[10px] font-black uppercase tracking-[0.12em] text-[#FF5A1F]">
              {part({ month: "short" })}
            </span>
            <span className="mt-1 text-3xl font-black leading-none tracking-tight text-white">
              {part({ day: "numeric" })}
            </span>
          </div>

          <div className="min-w-0 flex-1">
            <p className="mb-2 text-[10px] font-black uppercase tracking-[0.16em] text-[#FF5A1F]">
              {CATEGORY_LABEL[event.category] ?? event.category}
            </p>

            <h3 className="line-clamp-2 min-h-13 text-base font-black leading-snug text-white transition-colors group-hover:text-[#FF5A1F] sm:text-lg">
              {event.title}
            </h3>

            <ul className="mt-4 space-y-2.5 text-xs leading-relaxed text-white/60 sm:text-sm">
              <li className="flex min-w-0 items-start gap-2.5">
                <CalendarDays
                  className="mt-0.5 size-4 shrink-0 text-[#FF5A1F]"
                  aria-hidden="true"
                />
                <span className="min-w-0">
                  {formatDateTime(event.startsAt)}
                </span>
              </li>

              <li className="flex min-w-0 items-start gap-2.5">
                <MapPin
                  className="mt-0.5 size-4 shrink-0 text-[#FF5A1F]"
                  aria-hidden="true"
                />
                <span className="line-clamp-1 min-w-0">
                  {event.venue}, {event.city}
                </span>
              </li>

              {event.sellerRating ? (
                <li className="flex min-w-0 items-start gap-2.5">
                  <Star
                    className="mt-0.5 size-4 shrink-0 fill-[#FF5A1F] text-[#FF5A1F]"
                    aria-hidden="true"
                  />
                  <span className="min-w-0">
                    <span className="sr-only">Organiser rating: </span>
                    {event.sellerRating.average.toFixed(1)}
                    <span className="ml-1 text-white/40">
                      ({event.sellerRating.count} ratings)
                    </span>
                  </span>
                </li>
              ) : null}
            </ul>
          </div>
        </div>

        <div className="mx-4 flex items-center justify-between gap-3 border-t border-white/15 py-4 sm:mx-5">
          <span className="text-[10px] font-black uppercase tracking-[0.13em] text-white/40">
            {pricing.soldOut ? "Availability" : "Ticket access"}
          </span>
          <span className="text-xs font-black text-[#FF5A1F] transition-colors group-hover:text-white">
            {pricing.soldOut ? "View event" : "Explore tickets"}
            <ArrowUpRight
              className="ml-1 inline size-3.5"
              aria-hidden="true"
            />
          </span>
        </div>
      </Link>

      <div className="absolute right-3 top-3 z-10">
        <HeartButton eventId={event.id} title={event.title} />
      </div>
    </article>
  );
}

/*
 * END OF FILE: frontend/src/components/EventCard.tsx
 */
