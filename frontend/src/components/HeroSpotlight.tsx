// ==========================================
// FILE: frontend/src/components/HeroSpotlight.tsx
// PURPOSE: One featured event, shown large beside the home page search.
// ==========================================
import { Link } from "react-router-dom";
import { CalendarDays, MapPin } from "lucide-react";
import { eventPricing } from "../lib/events";
import { formatDateTime } from "../lib/format";
import type { EventSummary } from "../lib/types";
import Badge from "./ui/Badge";
import { buttonClasses } from "./ui/styles";

export default function HeroSpotlight({ event }: { event: EventSummary }) {
  const pricing = eventPricing(event);

  return (
    <Link to={`/events/${event.slug}`} className="group block overflow-hidden rounded-3xl border border-line bg-panel shadow-2xl shadow-brand/20">
      <div className="relative aspect-4/3 bg-[radial-gradient(circle_at_30%_20%,rgba(var(--glow-a),0.45),transparent_60%),radial-gradient(circle_at_80%_80%,rgba(var(--glow-b),0.3),transparent_55%)]">
        {event.bannerUrl ? (
          <img src={event.bannerUrl} alt="" className="size-full object-cover transition-transform duration-700 group-hover:scale-105" />
        ) : null}
        <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black via-black/70 to-transparent p-6 pt-20">
          <Badge tone={pricing.soldOut ? "brand" : "gold"}>{pricing.label}</Badge>
          <h2 className="mt-3 line-clamp-2 text-2xl font-extrabold text-white">{event.title}</h2>
          <p className="mt-2 flex items-center gap-2 text-sm text-white/80">
            <CalendarDays className="size-4 text-gold" aria-hidden="true" />
            {formatDateTime(event.startsAt)}
          </p>
          <p className="mt-1 flex items-center gap-2 text-sm text-white/80">
            <MapPin className="size-4 text-gold" aria-hidden="true" />
            {event.venue}, {event.city}
          </p>
          <span className={`${buttonClasses("primary", "sm")} mt-4`}>{pricing.soldOut ? "See event" : "Get tickets"}</span>
        </div>
      </div>
    </Link>
  );
}
// ==========================================
// END OF FILE: frontend/src/components/HeroSpotlight.tsx
// ==========================================