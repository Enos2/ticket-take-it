// ==========================================
// FILE: frontend/src/pages/public/Home.tsx
// PURPOSE: Landing page: hero with search and a featured event, events picked for the signed-in person, trending events, the next few events, recently viewed and what makes the platform different.
// ==========================================
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { ArrowRight, BadgeCheck, QrCode, ShieldCheck } from "lucide-react";
import EventCard from "../../components/EventCard";
import EventGrid from "../../components/EventGrid";
import HeroSpotlight from "../../components/HeroSpotlight";
import HomeSearch from "../../components/HomeSearch";
import RecentlyViewed from "../../components/RecentlyViewed";
import { buttonClasses } from "../../components/ui/styles";
import { api } from "../../lib/api";
import { useAuth } from "../../lib/authStore";
import { useTitle } from "../../lib/useTitle";
import type { EventSummary } from "../../lib/types";

const HIGHLIGHTS = [
  {
    icon: ShieldCheck,
    title: "Paid securely",
    text: "Pay by card or M-Pesa. Every payment is confirmed with the payment provider before your tickets are issued.",
  },
  {
    icon: QrCode,
    title: "Tickets on your phone",
    text: "Each ticket has its own QR code. Show it at the door and walk in.",
  },
  {
    icon: BadgeCheck,
    title: "No double bookings",
    text: "When the last ticket is gone, it is gone. Nobody pays for a ticket that does not exist.",
  },
];

export default function Home() {
  useTitle();

  const upcoming = useQuery({
    queryKey: ["events", "preview"],
    queryFn: () => api.list<EventSummary>("/events?page=1&limit=6"),
  });

  const trending = useQuery({
    queryKey: ["events", "trending"],
    queryFn: () => api.get<EventSummary[]>("/events/trending"),
  });

  // Picked from the person's tickets and favourites. A person with no history gets the popular list, which Trending already shows, so only personal picks are used here.
  const user = useAuth((s) => s.user);
  const forYou = useQuery({
    queryKey: ["events", "recommended", user?.id],
    queryFn: () => api.get<{ reason: "personalised" | "popular"; items: EventSummary[] }>("/events/recommended"),
    enabled: Boolean(user),
    staleTime: 5 * 60_000,
  });
  const picks = forYou.data?.reason === "personalised" ? forYou.data.items.slice(0, 4) : [];

  const events = upcoming.data?.items ?? [];
  const hasMore = (upcoming.data?.meta.total ?? 0) > events.length;
  const hot = (trending.data ?? []).slice(0, 4);

  const spotlight = hot[0] ?? events[0];

  return (
    <>
      {/* hero */}
      <section className="relative overflow-hidden border-b border-line">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,rgba(var(--glow-a),0.28),transparent_55%),radial-gradient(ellipse_at_bottom_right,rgba(var(--glow-b),0.18),transparent_50%)]"
        />
        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-[1.3fr_1fr]">
          <div>
            <p className="mb-4 text-sm font-semibold tracking-[0.25em] text-gold uppercase">Live events across Kenya</p>
            <h1 className="max-w-3xl text-5xl leading-[1.05] font-extrabold tracking-tight text-fg sm:text-7xl">
              Your World. <span className="block text-brand">Your Moment.</span>
            </h1>
            <p className="mt-5 max-w-xl text-lg text-muted">
              Find what is happening near you and get your tickets in minutes, paid by card or M-Pesa.
            </p>
            <HomeSearch />
          </div>
          {spotlight ? <HeroSpotlight event={spotlight} /> : null}
        </div>
      </section>

      {/* picked for the signed-in person: only shown when there is something to go on */}
      {picks.length > 0 ? (
        <section className="mx-auto max-w-6xl px-4 pt-14 sm:px-6" aria-label="Recommended events">
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-fg sm:text-3xl">Recommended for you</h2>
            <p className="mt-1 text-sm text-muted">Based on the events you have been to and saved.</p>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {picks.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
        </section>
      ) : null}

      {/* trending: only shown once people have been buying */}
      {hot.length > 0 ? (
        <section className="mx-auto max-w-6xl px-4 pt-14 sm:px-6" aria-label="Trending events">
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-fg sm:text-3xl">Trending this week</h2>
            <p className="mt-1 text-sm text-muted">The events selling the most tickets right now.</p>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {hot.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
        </section>
      ) : null}

      {/* upcoming */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-fg sm:text-3xl">Happening soon</h2>
            <p className="mt-1 text-sm text-muted">The next events on the calendar.</p>
          </div>
          {hasMore ? (
            <Link to="/events" className="hidden items-center gap-1.5 text-sm font-semibold text-gold hover:underline sm:inline-flex">
              View all events
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          ) : null}
        </div>

        <EventGrid
          events={events}
          loading={upcoming.isPending}
          error={upcoming.isError ? upcoming.error : null}
          onRetry={() => void upcoming.refetch()}
        />

        {hasMore ? (
          <div className="mt-10 flex justify-center sm:hidden">
            <Link to="/events" className={buttonClasses("secondary")}>
              View all events
            </Link>
          </div>
        ) : null}
      </section>

      <RecentlyViewed />

      {/* why */}
      <section className="border-t border-line bg-panel/40">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-14 sm:px-6 md:grid-cols-3">
          {HIGHLIGHTS.map(({ icon: Icon, title, text }) => (
            <div key={title}>
              <div className="mb-4 flex size-11 items-center justify-center rounded-xl border border-line bg-panel text-gold">
                <Icon className="size-5" aria-hidden="true" />
              </div>
              <h3 className="text-lg font-semibold text-fg">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{text}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
// ==========================================
// END OF FILE: frontend/src/pages/public/Home.tsx
// ==========================================