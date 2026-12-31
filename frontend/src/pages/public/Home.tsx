/*
PROJECT: Ticket Take It
PATH: frontend/src/pages/public/Home.tsx
STATUS: Cinematic 2.0 — Homepage redesign
PURPOSE: Present Ticket Take It as a premium event discovery and ticketing
platform, with a cinematic hero, personalised recommendations, trending
events, upcoming events and platform benefits.
DETAILED EXPLANATION:
Preserves the existing API queries, authentication-aware recommendations,
event selection, loading and error handling, navigation and recently viewed
events. Changes the page composition and visual hierarchy without changing
the underlying event or ticketing functionality.
*/

import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  BadgeCheck,
  QrCode,
  ShieldCheck,
} from "lucide-react";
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
    title: "Payments you can trust",
    text: "Pay by card or M-Pesa. Payments are verified before tickets are issued.",
  },
  {
    icon: QrCode,
    title: "Your ticket. On your phone.",
    text: "Get a unique QR ticket and present it at the entrance for check-in.",
  },
  {
    icon: BadgeCheck,
    title: "Real ticket availability",
    text: "Ticket inventory is protected against overselling, so your booking means something.",
  },
];

function SectionHeading({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow: string;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div>
        <p className="mb-2 text-xs font-bold tracking-[0.2em] text-brand uppercase">
          {eyebrow}
        </p>
        <h2 className="text-2xl font-extrabold tracking-tight text-fg sm:text-3xl">
          {title}
        </h2>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted sm:text-base">
          {description}
        </p>
      </div>
      {action}
    </div>
  );
}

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

  const user = useAuth((state) => state.user);

  const forYou = useQuery({
    queryKey: ["events", "recommended", user?.id],
    queryFn: () =>
      api.get<{
        reason: "personalised" | "popular";
        items: EventSummary[];
      }>("/events/recommended"),
    enabled: Boolean(user),
    staleTime: 5 * 60_000,
  });

  const picks =
    forYou.data?.reason === "personalised"
      ? forYou.data.items.slice(0, 4)
      : [];

  const events = upcoming.data?.items ?? [];
  const hasMore = (upcoming.data?.meta.total ?? 0) > events.length;
  const hot = (trending.data ?? []).slice(0, 4);
  const spotlight = hot[0] ?? events[0];

  return (
    <main className="min-h-screen bg-ink">
      {/* Cinematic hero */}
      <section className="relative isolate overflow-hidden border-b border-line">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10"
        >
          <div className="absolute -top-48 -left-32 size-136 rounded-full bg-brand/10 blur-[130px]" />
          <div className="absolute top-24 right-0 size-120 rounded-full bg-orange-500/5 blur-[120px]" />
          <div className="absolute inset-0 bg-[linear-gradient(115deg,rgba(11,13,18,0.98)_0%,rgba(11,13,18,0.93)_48%,rgba(11,13,18,0.78)_100%)]" />
          <div className="absolute inset-0 opacity-[0.035] bg-[linear-gradient(rgba(255,255,255,0.5)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.5)_1px,transparent_1px)] bg-size-[72px_72px]" />
        </div>

        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:py-24">
          <div className="max-w-2xl">
            <div className="mb-6 inline-flex items-center gap-3 rounded-full border border-brand/25 bg-brand/5 px-4 py-2">
              <span className="size-2 rounded-full bg-brand shadow-[0_0_12px_rgba(255,96,61,0.8)]" />
              <span className="text-xs font-bold tracking-[0.18em] text-brand uppercase">
                Discover experiences across Kenya
              </span>
            </div>

            <h1 className="max-w-3xl text-5xl leading-[1.02] font-black tracking-[-0.055em] text-fg sm:text-6xl lg:text-7xl xl:text-[5.4rem]">
              Make room
              <br />
              for your
              <br />
              <span className="text-brand">next moment.</span>
            </h1>

            <p className="mt-7 max-w-xl text-base leading-8 text-muted sm:text-lg">
              From unforgettable nights to the experiences worth travelling
              for, discover what is happening and secure your place.
            </p>

            <HomeSearch />

            <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-3 text-xs font-medium text-muted">
              <span className="inline-flex items-center gap-2">
                <ShieldCheck className="size-4 text-brand" aria-hidden="true" />
                Secure payments
              </span>
              <span className="inline-flex items-center gap-2">
                <QrCode className="size-4 text-brand" aria-hidden="true" />
                Mobile QR tickets
              </span>
              <span className="inline-flex items-center gap-2">
                <BadgeCheck className="size-4 text-brand" aria-hidden="true" />
                Verified transactions
              </span>
            </div>
          </div>

          {spotlight ? (
            <div className="relative mx-auto w-full max-w-xl lg:ml-auto">
              <div
                aria-hidden="true"
                className="absolute -inset-5 rounded-4xl bg-brand/10 blur-3xl"
              />
              <div className="relative">
                <div className="mb-4 flex items-center justify-between">
                  <p className="text-xs font-bold tracking-[0.2em] text-muted uppercase">
                    In the spotlight
                  </p>
                  <span className="flex items-center gap-2 text-xs font-semibold text-brand">
                    <span className="size-1.5 rounded-full bg-brand" />
                    Featured experience
                  </span>
                </div>
                <HeroSpotlight event={spotlight} />
              </div>
            </div>
          ) : (
            <div className="hidden min-h-96 items-center justify-center rounded-3xl border border-dashed border-line bg-panel/30 p-10 text-center lg:flex">
              <div className="max-w-xs">
                <div className="mx-auto mb-5 flex size-16 items-center justify-center rounded-2xl border border-brand/20 bg-brand/10 text-brand">
                  <QrCode className="size-7" aria-hidden="true" />
                </div>
                <p className="text-lg font-bold text-fg">
                  Your next experience starts here.
                </p>
                <p className="mt-2 text-sm leading-relaxed text-muted">
                  Explore the latest events and find something worth showing
                  up for.
                </p>
                <Link
                  to="/events"
                  className={`${buttonClasses("primary")} mt-6`}
                >
                  Explore events
                </Link>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Personalised recommendations */}
      {picks.length > 0 ? (
        <section
          className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:pt-20"
          aria-label="Recommended events"
        >
          <SectionHeading
            eyebrow="Selected for you"
            title="Your kind of experiences."
            description="Events picked using the events you have attended and saved."
          />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {picks.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
        </section>
      ) : null}

      {/* Trending events */}
      {hot.length > 0 ? (
        <section
          className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:pt-20"
          aria-label="Trending events"
        >
          <SectionHeading
            eyebrow="The crowd is talking"
            title="Trending right now."
            description="Discover the events attracting attention and selling tickets."
            action={
              <Link
                to="/events"
                className="hidden items-center gap-2 text-sm font-bold text-brand transition-colors hover:text-white sm:inline-flex"
              >
                Explore all events
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            }
          />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {hot.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
        </section>
      ) : null}

      {/* Upcoming events */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-20">
        <SectionHeading
          eyebrow="Find your next plan"
          title="Coming up."
          description="The next experiences on the calendar. Find your place and make a plan."
          action={
            hasMore ? (
              <Link
                to="/events"
                className="hidden items-center gap-2 text-sm font-bold text-brand transition-colors hover:text-white sm:inline-flex"
              >
                View all events
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            ) : undefined
          }
        />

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

      {/* Platform benefits */}
      <section className="relative overflow-hidden border-t border-line bg-panel/45">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-32 left-1/2 size-96 -translate-x-1/2 rounded-full bg-brand/5 blur-[100px]"
        />
        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-20">
          <div className="mb-10 max-w-2xl">
            <p className="mb-3 text-xs font-bold tracking-[0.2em] text-brand uppercase">
              The Ticket Take It difference
            </p>
            <h2 className="text-3xl font-black tracking-tight text-fg sm:text-4xl">
              Less worrying.
              <span className="text-brand"> More living.</span>
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted sm:text-base">
              A simpler way to discover events, book your place and arrive
              ready for the experience.
            </p>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {HIGHLIGHTS.map(({ icon: Icon, title, text }) => (
              <article
                key={title}
                className="rounded-2xl border border-line bg-ink/70 p-6 transition-colors hover:border-brand/35"
              >
                <div className="mb-5 flex size-12 items-center justify-center rounded-xl border border-brand/20 bg-brand/10 text-brand">
                  <Icon className="size-5" aria-hidden="true" />
                </div>
                <h3 className="text-lg font-bold text-fg">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">
                  {text}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}

/* End of file */