
/*
 * PROJECT: Ticket Take It
 * PATH: frontend/src/components/HeroSpotlight.tsx
 * STATUS: PURE CONTRAST — FEATURED EVENT
 * PURPOSE: Present the featured event using natural photography and clean typography.
 * DETAILED EXPLANATION:
 * - Keeps event artwork natural and free from colour overlays.
 * - Separates the photograph from the event information.
 * - Uses a solid black information panel.
 * - Uses white typography and electric orange actions.
 * - Preserves pricing, sold-out state, date, venue and event route.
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
      className="group block overflow-hidden border border-white/30 bg-black transition-colors duration-200 hover:border-brand"
    >
      <div className="relative aspect-16/10 overflow-hidden bg-black">
        {event.bannerUrl ? (
          <img
            src={event.bannerUrl}
            alt=""
            loading="eager"
            fetchPriority="high"
            className="absolute inset-0 size-full object-cover transition-transform duration-500 group-hover:scale-[1.025]"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center bg-black">
            <Ticket className="size-20 text-brand" strokeWidth={1} />
          </div>
        )}

        <div className="absolute left-4 top-4 inline-flex items-center gap-2 bg-black px-3 py-2 text-[10px] font-black tracking-[0.16em] text-white uppercase">
          <span className="size-2 bg-brand" />
          In the spotlight
        </div>

        <span className="absolute right-4 top-4 flex size-10 items-center justify-center bg-brand text-black">
          <ArrowUpRight className="size-5" aria-hidden="true" />
        </span>
      </div>

      <div className="p-5 sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-3">
          <Badge tone={pricing.soldOut ? "brand" : "gold"}>
            {pricing.label}
          </Badge>

          <span className="text-[10px] font-bold tracking-[0.15em] text-white/60 uppercase">
            Featured event
          </span>
        </div>

        <h2 className="line-clamp-2 text-2xl leading-[1.08] font-black tracking-[-0.04em] text-white transition-colors group-hover:text-brand sm:text-3xl">
          {event.title}
        </h2>

        <div className="mt-5 grid gap-3 text-sm font-medium text-white/75">
          <p className="flex min-w-0 items-center gap-3">
            <CalendarDays className="size-4 shrink-0 text-brand" />
            <span className="min-w-0">{formatDateTime(event.startsAt)}</span>
          </p>

          <p className="flex min-w-0 items-center gap-3">
            <MapPin className="size-4 shrink-0 text-brand" />
            <span className="min-w-0 truncate">
              {event.venue}, {event.city}
            </span>
          </p>
        </div>

        <div className="mt-5 flex items-center justify-between gap-3 border-t border-white/25 pt-5">
          <span className="inline-flex items-center gap-2 bg-brand px-5 py-3 text-xs font-black text-black transition-colors group-hover:bg-white">
            <Ticket className="size-4" aria-hidden="true" />
            {pricing.soldOut ? "View event" : "Get tickets"}
          </span>

          <span className="text-right text-[10px] font-bold tracking-wider text-white/60 uppercase">
            Discover
            <br />
            this experience
          </span>
        </div>
      </div>
    </Link>
  );
}

/*
 * END OF FILE: frontend/src/components/HeroSpotlight.tsx
 */
