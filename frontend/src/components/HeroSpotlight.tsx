
/*
 * PROJECT: Ticket Take It
 * PATH: frontend/src/components/HeroSpotlight.tsx
 * STATUS: CINEMATIC 3.0 — FEATURED EVENT
 * PURPOSE: Present a featured event as a prominent visual destination.
 * DETAILED EXPLANATION:
 * - Uses the event banner as the main visual.
 * - Adds cinematic image overlays and stronger typography.
 * - Preserves event pricing, sold-out state, date and venue information.
 * - Preserves navigation to the original event detail route.
 */

import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  CalendarDays,
  MapPin,
  Ticket,
} from "lucide-react";

import { eventPricing } from "../lib/events";
import { formatDateTime } from "../lib/format";
import type { EventSummary } from "../lib/types";
import Badge from "./ui/Badge";

export default function HeroSpotlight({
  event,
}: {
  event: EventSummary;
}) {
  const pricing = eventPricing(event);

  return (
    <Link
      to={`/events/${event.slug}`}
      aria-label={`View ${event.title}`}
      className="group relative block overflow-hidden rounded-[1.75rem] border border-white/15 bg-panel shadow-2xl shadow-black/40 transition-all duration-500 hover:-translate-y-1 hover:border-brand/60"
    >
      <div className="relative aspect-4/5 min-h-110 overflow-hidden sm:min-h-125">
        {event.bannerUrl ? (
          <img
            src={event.bannerUrl}
            alt=""
            loading="eager"
            className="absolute inset-0 size-full object-cover transition-transform duration-1000 ease-out group-hover:scale-105"
          />
        ) : (
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[radial-gradient(ellipse_at_25%_20%,rgba(255,96,61,0.35),transparent_45%),linear-gradient(145deg,#26313B,#171B24_60%,#0B0D12)]"
          />
        )}

        <div
          aria-hidden="true"
          className="absolute inset-0 bg-linear-to-t from-black via-black/55 to-black/10"
        />

        <div
          aria-hidden="true"
          className="absolute inset-0 bg-linear-to-r from-black/35 via-transparent to-transparent"
        />

        <div className="absolute inset-x-0 top-0 flex items-center justify-between gap-3 p-5 sm:p-6">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-black/40 px-3 py-2 text-[10px] font-black tracking-[0.16em] text-white uppercase backdrop-blur-md">
            <span className="size-1.5 rounded-full bg-brand" />
            In the spotlight
          </span>

          <span className="flex size-10 items-center justify-center rounded-full border border-white/25 bg-black/35 text-white backdrop-blur-md transition-all group-hover:border-brand group-hover:bg-brand group-hover:text-ink">
            <ArrowUpRight className="size-5" aria-hidden="true" />
          </span>
        </div>

        <div className="absolute inset-x-0 bottom-0 p-5 sm:p-7">
          <div className="mb-4">
            <Badge tone={pricing.soldOut ? "brand" : "gold"}>
              {pricing.label}
            </Badge>
          </div>

          <h2 className="max-w-md text-3xl leading-[1.05] font-black tracking-[-0.045em] text-white sm:text-4xl">
            {event.title}
          </h2>

          <div className="mt-5 space-y-3 text-sm font-medium text-white/80">
            <p className="flex items-center gap-3">
              <CalendarDays className="size-4 shrink-0 text-brand" />
              <span>{formatDateTime(event.startsAt)}</span>
            </p>
            <p className="flex items-center gap-3">
              <MapPin className="size-4 shrink-0 text-brand" />
              <span className="line-clamp-1">
                {event.venue}, {event.city}
              </span>
            </p>
          </div>

          <div className="mt-6 flex items-center justify-between gap-3 border-t border-white/20 pt-5">
            <span className="inline-flex items-center gap-2 rounded-full bg-brand px-5 py-3 text-xs font-black text-ink transition-colors group-hover:bg-white">
              <Ticket className="size-4" aria-hidden="true" />
              {pricing.soldOut ? "View event" : "Get tickets"}
            </span>

            <span className="text-right text-[10px] font-bold tracking-wider text-white/55 uppercase">
              Discover
              <br />
              this experience
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}

/*
 * END OF FILE: frontend/src/components/HeroSpotlight.tsx
 */
