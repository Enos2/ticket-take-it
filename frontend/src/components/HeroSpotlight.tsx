/*
PROJECT: Ticket Take It
PATH: frontend/src/components/HeroSpotlight.tsx
STATUS: Cinematic 2.0 — Featured event component
PURPOSE: Display the selected featured event as a prominent visual entry
point from the homepage into event details and ticket purchasing.
DETAILED EXPLANATION:
Preserves event pricing, sold-out handling, event links, date formatting,
venue information and the existing Badge component. Introduces a cinematic
image treatment, stronger event hierarchy and a clearer ticket action.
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
import { buttonClasses } from "./ui/styles";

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
      className="group relative block overflow-hidden rounded-[1.75rem] border border-white/10 bg-panel shadow-2xl shadow-black/40 transition duration-500 hover:-translate-y-1 hover:border-brand/40"
    >
      <div className="relative aspect-4/5 min-h-100 overflow-hidden bg-panel-2 sm:aspect-5/4 lg:aspect-4/5">
        {event.bannerUrl ? (
          <img
            src={event.bannerUrl}
            alt=""
            className="absolute inset-0 w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
            style={{ height: "100%" }}
          />
        ) : (
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[radial-gradient(ellipse_at_25%_20%,rgba(255,96,61,0.3),transparent_45%),linear-gradient(145deg,#26313B_0%,#171B24_55%,#0B0D12_100%)]"
          />
        )}

        <div
          aria-hidden="true"
          className="absolute inset-0 bg-linear-to-t from-black via-black/65 to-black/5"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-linear-to-r from-black/25 to-transparent"
        />

        <div className="absolute inset-x-0 top-0 flex items-center justify-between gap-3 p-5 sm:p-6">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-black/35 px-3 py-1.5 text-[10px] font-bold tracking-[0.16em] text-white uppercase backdrop-blur-md">
            <span className="size-1.5 rounded-full bg-brand" />
            Featured event
          </span>
          <span className="flex size-10 items-center justify-center rounded-full border border-white/20 bg-black/35 text-white backdrop-blur-md transition-colors group-hover:border-brand group-hover:bg-brand">
            <ArrowUpRight className="size-5" aria-hidden="true" />
          </span>
        </div>

        <div className="absolute inset-x-0 bottom-0 p-5 sm:p-7">
          <div className="mb-4">
            <Badge tone={pricing.soldOut ? "brand" : "gold"}>
              {pricing.label}
            </Badge>
          </div>

          <h2 className="max-w-lg text-3xl leading-tight font-black tracking-tight text-white sm:text-4xl">
            {event.title}
          </h2>

          <div className="mt-5 space-y-3 text-sm text-white/80">
            <p className="flex items-center gap-3">
              <CalendarDays
                className="size-4 shrink-0 text-brand"
                aria-hidden="true"
              />
              <span>{formatDateTime(event.startsAt)}</span>
            </p>
            <p className="flex items-center gap-3">
              <MapPin
                className="size-4 shrink-0 text-brand"
                aria-hidden="true"
              />
              <span className="line-clamp-1">
                {event.venue}, {event.city}
              </span>
            </p>
          </div>

          <div className="mt-6 flex items-center justify-between gap-4 border-t border-white/15 pt-5">
            <span
              className={`${buttonClasses("primary", "sm")} pointer-events-none gap-2`}
            >
              <Ticket className="size-4" aria-hidden="true" />
              {pricing.soldOut ? "View event" : "Get tickets"}
            </span>
            <span className="text-xs font-semibold text-white/60">
              Discover the experience
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}

/* End of file */