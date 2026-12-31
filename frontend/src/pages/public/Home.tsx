
/*
 * PROJECT: Ticket Take It
 * PATH: frontend/src/pages/public/Home.tsx
 * STATUS: CINEMATIC 3.0 — FULL HOMEPAGE REDESIGN
 * PURPOSE: Deliver the primary event discovery and ticketing storefront.
 * DETAILED EXPLANATION:
 * - Introduces a full-width, image-led cinematic homepage hero.
 * - Keeps the existing upcoming, trending and personalised event queries.
 * - Adds a visual category discovery section.
 * - Features a prominent event spotlight and search experience.
 * - Adds a dedicated organiser acquisition section.
 * - Preserves event links, recommendations and recently viewed events.
 * - Leaves advertising space in the page architecture without inventing
 *   campaigns or presenting unsponsored events as sponsored.
 */

import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  CalendarDays,
  Music2,
  MoonStar,
  Palette,
  Trophy,
  Utensils,
  Users,
  BriefcaseBusiness,
  Ticket,
  ShieldCheck,
  QrCode,
  Sparkles,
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

const CATEGORIES = [
  { label: "Music", value: "MUSIC", icon: Music2, description: "Live shows and festivals" },
  { label: "Nightlife", value: "NIGHTLIFE", icon: MoonStar, description: "Nights worth going out for" },
  { label: "Arts & culture", value: "ARTS", icon: Palette, description: "Creativity and culture" },
  { label: "Sports", value: "SPORTS", icon: Trophy, description: "Competition and action" },
  { label: "Food & drink", value: "FOOD", icon: Utensils, description: "Good food, great company" },
  { label: "Community", value: "COMMUNITY", icon: Users, description: "People coming together" },
  { label: "Conferences", value: "CONFERENCE", icon: BriefcaseBusiness, description: "Ideas and connections" },
  { label: "Family", value: "FAMILY", icon: Sparkles, description: "Experiences for everyone" },
] as const;

const HIGHLIGHTS = [
  {
    icon: ShieldCheck,
    title: "Payments you can trust",
    text: "Pay using supported card and M-Pesa options, with payment verification before tickets are issued.",
  },
  {
    icon: QrCode,
    title: "Your ticket, ready when you are",
    text: "Access your booking and unique QR ticket from your account.",
  },
  {
    icon: BadgeCheck,
    title: "A booking you can rely on",
    text: "Ticket availability is protected against overselling.",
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
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div>
        <p className="mb-2 text-[10px] font-black tracking-[0.24em] text-brand uppercase">
          {eyebrow}
        </p>
        <h2 className="text-3xl leading-tight font-black tracking-[-0.04em] text-fg sm:text-4xl">
          {title}
        </h2>
        {description ? (
          <p className="mt-3 max-w-2xl text-sm leading-7 text-muted sm:text-base">
            {description}
          </p>
        ) : null}
      </div>
      {action}
    </div>
  );
}

export default function Home() {
  useTitle();

  const upcoming = useQuery({
    queryKey: ["events", "preview"],
    queryFn: () => api.list<EventSummary>("/events?page=1&limit=8"),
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

  const events = upcoming.data?.items ?? [];
  const hot = (trending.data ?? []).slice(0, 4);

  const picks =
    forYou.data?.reason === "personalised"
      ? forYou.data.items.slice(0, 4)
      : [];

  const spotlight = hot[0] ?? events[0];
  const hasMore = (upcoming.data?.meta.total ?? 0) > events.length;

  return (
    <main className="min-h-screen overflow-hidden bg-ink">
      {/* FULL-WIDTH CINEMATIC HERO */}
      <section className="relative isolate min-h-172.5 overflow-hidden border-b border-white/10 lg:min-h-190">
        {spotlight?.bannerUrl ? (
          <img
            src={spotlight.bannerUrl}
            alt=""
            fetchPriority="high"
            className="absolute inset-0 -z-30 size-full object-cover object-center"
          />
        ) : null}

        <div
          aria-hidden="true"
          className="absolute inset-0 -z-20 bg-[radial-gradient(ellipse_at_15%_40%,rgba(255,96,61,0.20),transparent_45%),linear-gradient(100deg,#0B0D12_0%,rgba(11,13,18,0.97)_38%,rgba(11,13,18,0.72)_72%,rgba(11,13,18,0.85)_100%)]"
        />

        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-linear-to-t from-ink via-ink/20 to-ink/30"
        />

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 opacity-[0.035] bg-[linear-gradient(rgba(255,255,255,0.7)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.7)_1px,transparent_1px)] bg-size-[80px_80px]"
        />

        <div className="mx-auto grid min-h-172.5 max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 lg:min-h-190 lg:grid-cols-[1.1fr_0.9fr] lg:gap-10 lg:px-8 lg:py-20">
          <div className="relative z-10 max-w-3xl">
            <div className="mb-7 inline-flex items-center gap-3 rounded-full border border-brand/30 bg-black/30 px-4 py-2.5 backdrop-blur-md">
              <span className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-brand opacity-60" />
                <span className="relative inline-flex size-2 rounded-full bg-brand" />
              </span>
              <span className="text-[10px] font-black tracking-[0.2em] text-white uppercase sm:text-xs">
                Discover experiences across Kenya
              </span>
            </div>

            <h1 className="max-w-3xl text-[3.5rem] leading-[0.94] font-black tracking-[-0.07em] text-white sm:text-7xl lg:text-[5.8rem] xl:text-[6.5rem]">
              Life happens
              <br />
              <span className="text-brand">out there.</span>
              <br />
              Be part of it.
            </h1>

            <p className="mt-7 max-w-xl text-base leading-8 text-white/70 sm:text-lg">
              Concerts. Festivals. Nights out. New connections. Find the
              experiences happening around you and get your place.
            </p>

            <HomeSearch />

            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 text-xs font-semibold text-white/65">
              <span className="inline-flex items-center gap-2">
                <ShieldCheck className="size-4 text-brand" />
                Secure booking
              </span>
              <span className="inline-flex items-center gap-2">
                <Ticket className="size-4 text-brand" />
                Digital tickets
              </span>
              <span className="inline-flex items-center gap-2">
                <QrCode className="size-4 text-brand" />
                QR entry
              </span>
            </div>
          </div>

          <div className="relative z-10 mx-auto w-full max-w-md lg:ml-auto">
            {spotlight ? (
              <HeroSpotlight event={spotlight} />
            ) : (
              <div className="rounded-3xl border border-white/10 bg-panel/80 p-8 backdrop-blur-xl">
                <CalendarDays className="size-9 text-brand" />
                <h2 className="mt-5 text-2xl font-black text-fg">
                  Your next experience is waiting.
                </h2>
                <p className="mt-3 text-sm leading-7 text-muted">
                  Explore upcoming events and discover something worth
                  showing up for.
                </p>
                <Link
                  to="/events"
                  className={`${buttonClasses("primary")} mt-6`}
                >
                  Explore events
                </Link>
              </div>
            )}

            <p className="mt-4 text-center text-[10px] font-bold tracking-[0.18em] text-white/45 uppercase">
              Find it. Book it. Experience it.
            </p>
          </div>
        </div>

        <div className="absolute right-0 bottom-0 left-0 h-px bg-linear-to-r from-transparent via-brand/60 to-transparent" />
      </section>

      {/* CATEGORY DISCOVERY */}
      <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8 lg:pt-20">
        <SectionHeading
          eyebrow="Find your scene"
          title="What are you in the mood for?"
          description="Start with what you love. Discover something new along the way."
        />

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
          {CATEGORIES.map(({ label, value, icon: Icon, description }) => (
            <Link
              key={value}
              to={`/events?category=${value}`}
              className="group flex min-h-36 flex-col justify-between rounded-2xl border border-line bg-panel/70 p-4 transition-all duration-300 hover:-translate-y-1 hover:border-brand/50 hover:bg-panel sm:min-h-40 sm:p-5"
            >
              <span className="flex size-11 items-center justify-center rounded-xl bg-brand/10 text-brand transition-colors group-hover:bg-brand group-hover:text-ink">
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <span>
                <span className="block text-sm font-extrabold text-fg">
                  {label}
                </span>
                <span className="mt-1 block text-[10px] leading-4 text-muted">
                  {description}
                </span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* TRENDING */}
      {hot.length > 0 ? (
        <section className="mx-auto max-w-7xl px-4 pt-20 sm:px-6 lg:px-8 lg:pt-24">
          <SectionHeading
            eyebrow="The events getting attention"
            title="Everyone's talking."
            description="See what's attracting the crowd right now."
            action={
              <Link
                to="/events"
                className="inline-flex items-center gap-2 text-sm font-bold text-brand transition-colors hover:text-white"
              >
                All events <ArrowUpRight className="size-4" />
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

      {/* PERSONAL RECOMMENDATIONS */}
      {picks.length > 0 ? (
        <section className="mx-auto max-w-7xl px-4 pt-20 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="Picked around you"
            title="Made for your kind of plans."
            description="Recommendations informed by the events you have attended and saved."
          />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {picks.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
        </section>
      ) : null}

      {/* UPCOMING EVENTS */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-24">
        <SectionHeading
          eyebrow="Make a plan"
          title="Coming up."
          description="Your next great experience could be closer than you think."
          action={
            <Link
              to="/events"
              className="inline-flex items-center gap-2 text-sm font-bold text-brand transition-colors hover:text-white"
            >
              Browse the calendar <ArrowRight className="size-4" />
            </Link>
          }
        />

        <EventGrid
          events={events}
          loading={upcoming.isPending}
          error={upcoming.isError ? upcoming.error : null}
          onRetry={() => void upcoming.refetch()}
        />

        {hasMore ? (
          <div className="mt-10 flex justify-center">
            <Link
              to="/events"
              className={`${buttonClasses("secondary")} gap-2`}
            >
              Discover all events
              <ArrowRight className="size-4" />
            </Link>
          </div>
        ) : null}
      </section>

      <RecentlyViewed />

      {/* ORGANISER CONVERSION */}
      <section className="relative isolate overflow-hidden border-y border-white/10 bg-panel">
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_80%_50%,rgba(255,96,61,0.17),transparent_48%),linear-gradient(110deg,#171B24,#0B0D12)]"
        />

        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[1fr_auto] lg:px-8 lg:py-20">
          <div className="max-w-2xl">
            <p className="mb-3 text-[10px] font-black tracking-[0.22em] text-brand uppercase">
              For event organisers
            </p>
            <h2 className="text-3xl leading-tight font-black tracking-tighter text-fg sm:text-5xl">
              You create the moment.
              <span className="block text-brand">We'll help fill the room.</span>
            </h2>
            <p className="mt-5 max-w-xl text-sm leading-7 text-muted sm:text-base">
              Publish your event, manage ticket sales and give your audience
              a simpler way to book and show up.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row lg:flex-col">
            <Link
              to="/seller/apply"
              className={`${buttonClasses("primary", "lg")} justify-center gap-2`}
            >
              Start selling tickets
              <ArrowUpRight className="size-4" />
            </Link>
            <Link
              to="/events"
              className={`${buttonClasses("secondary", "lg")} justify-center`}
            >
              Explore events
            </Link>
          </div>
        </div>
      </section>

      {/* TRUST AND PLATFORM BENEFITS */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-24">
        <div className="mb-10 max-w-2xl">
          <p className="mb-3 text-[10px] font-black tracking-[0.22em] text-brand uppercase">
            The Ticket Take It difference
          </p>
          <h2 className="text-3xl leading-tight font-black tracking-tighter text-fg sm:text-4xl">
            More than a ticket.
            <span className="block text-muted">A way into the experience.</span>
          </h2>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {HIGHLIGHTS.map(({ icon: Icon, title, text }) => (
            <article
              key={title}
              className="rounded-2xl border border-line bg-panel/65 p-6 transition-colors hover:border-brand/35"
            >
              <span className="mb-6 flex size-12 items-center justify-center rounded-xl border border-brand/20 bg-brand/10 text-brand">
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <h3 className="text-lg font-extrabold text-fg">{title}</h3>
              <p className="mt-3 text-sm leading-7 text-muted">{text}</p>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}

/*
 * END OF FILE: frontend/src/pages/public/Home.tsx
 */
