
/*
 * PROJECT: Ticket Take It
 * PATH: frontend/src/pages/public/Home.tsx
 * STATUS: PURE CONTRAST — HOMEPAGE REDESIGN
 * PURPOSE: Deliver a bold, clean event discovery storefront.
 * DETAILED EXPLANATION:
 * - Uses a pure black homepage background.
 * - Uses white editorial typography and electric orange highlights.
 * - Separates the main introduction from the featured event artwork.
 * - Brings search and event discovery into the opening section.
 * - Preserves upcoming, trending and personalised event API queries.
 * - Preserves categories, recently viewed events and organiser conversion.
 * - Preserves existing event routes and booking functionality.
 * - Avoids gradients, colour glows and invented event content.
 */

import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import type { ReactNode } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  BriefcaseBusiness,
  CalendarDays,
  Music2,
  MoonStar,
  Palette,
  QrCode,
  ShieldCheck,
  Sparkles,
  Ticket,
  Trophy,
  Utensils,
  Users,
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
  {
    label: "Music",
    value: "MUSIC",
    icon: Music2,
    description: "Live shows and festivals",
  },
  {
    label: "Nightlife",
    value: "NIGHTLIFE",
    icon: MoonStar,
    description: "Nights worth going out for",
  },
  {
    label: "Arts & culture",
    value: "ARTS",
    icon: Palette,
    description: "Creativity and culture",
  },
  {
    label: "Sports",
    value: "SPORTS",
    icon: Trophy,
    description: "Competition and action",
  },
  {
    label: "Food & drink",
    value: "FOOD",
    icon: Utensils,
    description: "Food and dining",
  },
  {
    label: "Community",
    value: "COMMUNITY",
    icon: Users,
    description: "People coming together",
  },
  {
    label: "Conferences",
    value: "CONFERENCE",
    icon: BriefcaseBusiness,
    description: "Ideas and connections",
  },
  {
    label: "Family",
    value: "FAMILY",
    icon: Sparkles,
    description: "Experiences for everyone",
  },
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
  action?: ReactNode;
}) {
  return (
    <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div>
        <p className="mb-2 text-xs font-black tracking-[0.18em] text-brand uppercase">
          {eyebrow}
        </p>

        <h2 className="text-3xl leading-tight font-black tracking-[-0.04em] text-white sm:text-4xl">
          {title}
        </h2>

        {description ? (
          <p className="mt-3 max-w-2xl text-sm leading-7 text-white/70 sm:text-base">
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
    <main className="min-h-screen overflow-hidden bg-black text-white">
      {/* OPENING HERO */}
      <section className="border-b border-white/20 bg-black">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:min-h-165 lg:grid-cols-[1fr_0.9fr] lg:gap-14 lg:px-8 lg:py-16">
          <div className="max-w-2xl">
            <div className="mb-7 inline-flex items-center gap-3 border-l-4 border-brand pl-3">
              <span className="text-xs font-black tracking-[0.18em] text-white uppercase">
                Discover experiences across Kenya
              </span>
            </div>

            <h1 className="max-w-2xl text-[3.4rem] leading-[0.98] font-black tracking-[-0.065em] text-white sm:text-6xl lg:text-[5.2rem]">
              Life happens
              <br />
              <span className="text-brand">out there.</span>
              <br />
              Be part of it.
            </h1>

            <p className="mt-6 max-w-xl text-base leading-7 text-white/75 sm:text-lg">
              Concerts. Festivals. Nights out. New connections. Find the
              experiences happening around you and get your place.
            </p>

            <HomeSearch />

            <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3 text-xs font-bold text-white/75">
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

          <div className="w-full max-w-130 lg:ml-auto">
            {spotlight ? (
              <HeroSpotlight event={spotlight} />
            ) : (
              <div className="border border-white/30 bg-black p-8">
                <CalendarDays className="size-9 text-brand" />

                <h2 className="mt-5 text-2xl font-black text-white">
                  Your next experience is waiting.
                </h2>

                <p className="mt-3 text-sm leading-7 text-white/70">
                  Explore upcoming events and discover something worth
                  showing up for.
                </p>

                <Link
                  to="/events"
                  className={`${buttonClasses("primary")} mt-6`}
                >
                  Explore events
                  <ArrowUpRight className="size-4" />
                </Link>
              </div>
            )}

            <p className="mt-4 text-center text-[10px] font-bold tracking-[0.2em] text-white/55 uppercase">
              Find it. Book it. Experience it.
            </p>
          </div>
        </div>
      </section>

      {/* CATEGORY DISCOVERY */}
      <section className="mx-auto max-w-7xl px-4 pt-14 sm:px-6 lg:px-8 lg:pt-16">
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
              className="group flex min-h-36 flex-col justify-between border border-white/25 bg-black p-4 transition-colors duration-200 hover:border-brand sm:min-h-40 sm:p-5"
            >
              <span className="flex size-11 items-center justify-center border border-white/30 text-brand transition-colors group-hover:border-brand group-hover:bg-brand group-hover:text-black">
                <Icon className="size-5" aria-hidden="true" />
              </span>

              <span>
                <span className="block text-sm font-extrabold text-white">
                  {label}
                </span>

                <span className="mt-1 block text-[10px] leading-4 text-white/60">
                  {description}
                </span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* TRENDING EVENTS */}
      {hot.length > 0 ? (
        <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8 lg:pt-20">
          <SectionHeading
            eyebrow="The events getting attention"
            title="Everyone's talking."
            description="See what's attracting the crowd right now."
            action={
              <Link
                to="/events"
                className="inline-flex items-center gap-2 text-sm font-bold text-brand transition-colors hover:text-white"
              >
                All events
                <ArrowUpRight className="size-4" />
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
        <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8 lg:pt-20">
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
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <SectionHeading
          eyebrow="Make a plan"
          title="Coming up."
          description="Your next great experience could be closer than you think."
          action={
            <Link
              to="/events"
              className="inline-flex items-center gap-2 text-sm font-bold text-brand transition-colors hover:text-white"
            >
              Browse the calendar
              <ArrowRight className="size-4" />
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
      <section className="border-y border-white/25 bg-black">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[1fr_auto] lg:px-8 lg:py-20">
          <div className="max-w-2xl">
            <p className="mb-3 text-xs font-black tracking-[0.2em] text-brand uppercase">
              For event organisers
            </p>

            <h2 className="text-3xl leading-tight font-black tracking-tighter text-white sm:text-5xl">
              You create the moment.
              <span className="block text-brand">
                We'll help fill the room.
              </span>
            </h2>

            <p className="mt-5 max-w-xl text-sm leading-7 text-white/70 sm:text-base">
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

      {/* PLATFORM BENEFITS */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="mb-10 max-w-2xl">
          <p className="mb-3 text-xs font-black tracking-[0.2em] text-brand uppercase">
            The Ticket Take It difference
          </p>

          <h2 className="text-3xl leading-tight font-black tracking-tighter text-white sm:text-4xl">
            More than a ticket.
            <span className="block text-white/65">
              A way into the experience.
            </span>
          </h2>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {HIGHLIGHTS.map(({ icon: Icon, title, text }) => (
            <article
              key={title}
              className="border border-white/25 bg-black p-6 transition-colors hover:border-brand"
            >
              <span className="mb-6 flex size-12 items-center justify-center border border-brand text-brand">
                <Icon className="size-5" aria-hidden="true" />
              </span>

              <h3 className="text-lg font-extrabold text-white">{title}</h3>

              <p className="mt-3 text-sm leading-7 text-white/70">{text}</p>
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
