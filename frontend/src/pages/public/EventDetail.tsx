
/*
 * PROJECT: Ticket Take It
 * PATH: frontend/src/pages/public/EventDetail.tsx
 * STATUS: CINEMATIC REDESIGN
 * PURPOSE: Present event information, organiser details and ticket options in the Cinematic Experience visual identity.
 * DETAILED EXPLANATION:
 * - Preserves the existing event, similar-events and seat-map API requests.
 * - Preserves ticket availability, admin purchase restrictions and ticket selection.
 * - Preserves organiser follow, event saving, sharing, resale listings and reviews.
 * - Preserves event schema, recently viewed tracking and Nairobi time formatting.
 * - Introduces an image-led event banner, clearer information hierarchy and responsive layouts.
 */

import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowUpRight,
  CalendarDays,
  CalendarX2,
  Clock3,
  MapPin,
  ShieldCheck,
  Star,
  Ticket,
} from "lucide-react";

import EventCard from "../../components/EventCard";
import EventSchema from "../../components/EventSchema";
import FollowButton from "../../components/FollowButton";
import HeartButton from "../../components/HeartButton";
import ResaleListings from "../../components/ResaleListings";
import SeatPicker from "../../components/SeatPicker";
import ShareButton from "../../components/ShareButton";
import EventGallery from "../../components/EventGallery";
import EventReviews from "../../components/EventReviews";
import TicketPicker from "../../components/TicketPicker";

import Alert from "../../components/ui/Alert";
import Card from "../../components/ui/Card";
import EmptyState from "../../components/ui/EmptyState";
import { PageSpinner } from "../../components/ui/Spinner";
import { buttonClasses } from "../../components/ui/styles";

import { ApiRequestError, api, errorMessage } from "../../lib/api";
import { useAuth } from "../../lib/authStore";
import { eventTiming } from "../../lib/eventTiming";
import { formatDate, formatTime } from "../../lib/format";
import { recordView } from "../../lib/recent";
import { useTitle } from "../../lib/useTitle";

import type { PublicSeatMap } from "../../lib/seating";
import type { EventSummary } from "../../lib/types";

function DetailItem({
  icon,
  label,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex gap-4">
      <div className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/4 text-brand">
        {icon}
      </div>

      <div className="min-w-0 flex-1">
        <p className="mb-1 text-xs font-semibold tracking-[0.14em] text-muted uppercase">
          {label}
        </p>
        {children}
      </div>
    </div>
  );
}

function SectionHeading({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description?: string;
}) {
  return (
    <div className="mb-5">
      <p className="mb-2 text-xs font-bold tracking-[0.2em] text-brand uppercase">
        {eyebrow}
      </p>
      <h2 className="text-2xl font-extrabold tracking-tight text-fg sm:text-3xl">
        {title}
      </h2>
      {description ? (
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
          {description}
        </p>
      ) : null}
    </div>
  );
}

export default function EventDetail() {
  const { slug } = useParams<{ slug: string }>();
  const isAdmin = useAuth((s) => s.user?.role === "ADMIN");

  const query = useQuery({
    queryKey: ["event", slug],
    queryFn: () => api.get<EventSummary>(`/events/${slug}`),
    enabled: Boolean(slug),
  });

  const similar = useQuery({
    queryKey: ["events", "similar", slug],
    queryFn: () => api.get<EventSummary[]>(`/events/${slug}/similar`),
    enabled: Boolean(slug) && query.isSuccess,
  });

  const event = query.data;
  useTitle(event?.title);

  // The seat map refreshes periodically so buyers see current seat availability.
  const eventId = event?.id;

  const seatMap = useQuery({
    queryKey: ["seat-map", eventId],
    queryFn: () => api.get<PublicSeatMap>(`/events/${eventId}/seating/map`),
    enabled: Boolean(eventId),
    refetchInterval: 30_000,
  });

  // Keep the recently viewed event history working.
  const viewed = event?.slug;

  useEffect(() => {
    if (viewed) recordView(viewed);
  }, [viewed]);

  if (query.isPending) {
    return <PageSpinner />;
  }

  if (query.isError || !event) {
    const notFound =
      query.error instanceof ApiRequestError && query.error.status === 404;

    return (
      <main className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        {notFound ? (
          <EmptyState
            icon={<CalendarX2 className="size-6" aria-hidden="true" />}
            title="Event not found"
            text="It may have ended, or the link is incorrect."
            action={
              <Link to="/events" className={buttonClasses("secondary")}>
                Back to events
              </Link>
            }
          />
        ) : (
          <Alert>{errorMessage(query.error)}</Alert>
        )}
      </main>
    );
  }

  const tickets = event.ticketTypes.filter((ticket) => ticket.isActive);
  const related = similar.data ?? [];
  const timing = eventTiming(event.startsAt, event.endsAt);

  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${event.venue}, ${event.city}, ${event.country}`,
  )}`;

  // Seated ticket types are handled by SeatPicker, not TicketPicker.
  const sections = seatMap.data?.sections ?? [];
  const seatedTypeIds = new Set(sections.map((section) => section.ticketType.id));
  const plainTickets = tickets.filter(
    (ticket) => !seatedTypeIds.has(ticket.id),
  );

  return (
    <main className="min-h-screen pb-16">
      <EventSchema event={event} />

      <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
        {/* Navigation */}
        <Link
          to="/events"
          className="group mb-6 inline-flex items-center gap-2 text-sm font-semibold text-muted transition-colors hover:text-fg"
        >
          <span className="flex size-8 items-center justify-center rounded-full border border-line bg-panel transition-colors group-hover:border-brand/50 group-hover:text-brand">
            <ArrowLeft className="size-4" aria-hidden="true" />
          </span>
          Explore events
        </Link>

        {/* Cinematic event artwork */}
        <section
          aria-label="Event artwork"
          className="relative isolate mb-8 aspect-21/9 min-h-56 overflow-hidden rounded-2xl border border-white/10 bg-panel-2 sm:min-h-80 lg:rounded-3xl"
        >
          {event.bannerUrl ? (
            <img
              src={event.bannerUrl}
              alt=""
              className="absolute inset-0 w-full object-cover"
              style={{ height: "100%" }}
            />
          ) : (
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_20%_20%,rgba(255,96,61,0.28),transparent_48%),radial-gradient(ellipse_at_80%_80%,rgba(133,139,152,0.16),transparent_48%),linear-gradient(135deg,#171B24,#0B0D12)]" />
          )}

          <div className="absolute inset-0 bg-linear-to-t from-ink via-ink/20 to-black/10" />

          <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-4 p-5 sm:p-8 lg:p-10">
            <div>
              <p className="mb-2 text-xs font-bold tracking-[0.22em] text-brand uppercase">
                Ticket Take It presents
              </p>
              <p className="max-w-2xl text-sm font-medium text-white/80 sm:text-base">
                Your next experience starts here.
              </p>
            </div>

            {timing ? (
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/40 px-4 py-2 text-xs font-bold text-white backdrop-blur-md sm:text-sm">
                <span className="size-2 rounded-full bg-brand" />
                {timing}
              </span>
            ) : null}
          </div>
        </section>

        {/* Main event layout */}
        <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_360px] xl:gap-12">
          <div className="min-w-0">
            {/* Event identity */}
            <section>
              {timing ? (
                <p className="mb-3 text-xs font-bold tracking-[0.2em] text-brand uppercase">
                  {timing}
                </p>
              ) : null}

              <h1 className="max-w-4xl text-3xl leading-[1.08] font-black tracking-tight text-fg sm:text-4xl lg:text-5xl xl:text-6xl">
                {event.title}
              </h1>

              {event.seller ? (
                <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm">
                  <span className="text-muted">Organised by</span>

                  <Link
                    to={`/organizers/${event.seller.id}`}
                    className="font-bold text-fg underline decoration-brand/60 underline-offset-4 transition-colors hover:text-brand"
                  >
                    {event.seller.businessName}
                  </Link>

                  {event.sellerRating ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-panel px-2.5 py-1 text-xs font-semibold text-fg">
                      <Star
                        className="size-3.5 fill-brand text-brand"
                        aria-hidden="true"
                      />
                      {event.sellerRating.average.toFixed(1)}
                      <span className="text-muted">
                        ({event.sellerRating.count}{" "}
                        {event.sellerRating.count === 1 ? "review" : "reviews"})
                      </span>
                    </span>
                  ) : null}
                </div>
              ) : null}

              {/* Event actions */}
              <div className="mt-6 flex flex-wrap items-center gap-2.5 border-b border-line pb-7">
                {tickets.length > 0 && !isAdmin ? (
                  <a
                    href="#tickets"
                    className={`${buttonClasses("primary")} lg:hidden`}
                  >
                    <Ticket className="size-4" aria-hidden="true" />
                    Get tickets
                  </a>
                ) : null}

                <HeartButton
                  eventId={event.id}
                  title={event.title}
                  withLabel
                />

                <ShareButton
                  title={event.title}
                  path={`/events/${event.slug}`}
                />

                {event.seller ? (
                  <FollowButton
                    sellerId={event.seller.id}
                    name={event.seller.businessName}
                  />
                ) : null}
              </div>
            </section>

            {/* Event description */}
            <section className="py-8">
              <SectionHeading
                eyebrow="The experience"
                title="About this event"
              />

              <div className="max-w-3xl">
                <p className="text-base leading-8 whitespace-pre-line text-muted sm:text-lg sm:leading-9">
                  {event.description}
                </p>
              </div>
            </section>

            {/* Event gallery */}
            <section className="border-t border-line py-8">
              <EventGallery eventId={event.id} />
            </section>

            {/* Ticket selection */}
            <section
              id="tickets"
              className="scroll-mt-24 border-t border-line py-8"
            >
              <SectionHeading
                eyebrow="Secure your place"
                title="Choose your tickets"
                description="Select the ticket option that suits your experience."
              />

              {isAdmin ? (
                <Alert variant="info">
                  Admin accounts can't buy or reserve tickets. This protects
                  organisers and buyers from insider interference.
                </Alert>
              ) : tickets.length === 0 ? (
                <Card className="border border-line bg-panel p-6">
                  <div className="flex items-start gap-4">
                    <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-white/5 text-muted">
                      <Ticket className="size-5" aria-hidden="true" />
                    </div>
                    <div>
                      <h3 className="font-bold text-fg">
                        Tickets are not available yet
                      </h3>
                      <p className="mt-1 text-sm leading-relaxed text-muted">
                        Ticket sales for this event have not opened.
                      </p>
                    </div>
                  </div>
                </Card>
              ) : seatMap.isPending ? (
                <Card className="border border-line bg-panel p-6">
                  <p className="text-sm text-muted">
                    Loading ticket availability...
                  </p>
                </Card>
              ) : (
                <div className="space-y-10">
                  {seatMap.data && sections.length > 0 ? (
                    <div>
                      <div className="mb-4">
                        <h3 className="text-lg font-bold text-fg">
                          Select your seats
                        </h3>
                        <p className="mt-1 text-sm text-muted">
                          Choose from the available seating sections.
                        </p>
                      </div>
                      <SeatPicker event={event} map={seatMap.data} />
                    </div>
                  ) : null}

                  {plainTickets.length > 0 ? (
                    <div>
                      {sections.length > 0 ? (
                        <div className="mb-4">
                          <h3 className="text-lg font-bold text-fg">
                            General admission
                          </h3>
                          <p className="mt-1 text-sm text-muted">
                            Choose your ticket type and quantity.
                          </p>
                        </div>
                      ) : null}

                      <TicketPicker
                        event={event}
                        tickets={plainTickets}
                      />
                    </div>
                  ) : null}
                </div>
              )}
            </section>

            {/* Resale marketplace */}
            {isAdmin ? null : (
              <section className="border-t border-line py-8">
                <ResaleListings event={event} />
              </section>
            )}

            {/* Reviews */}
            <section className="border-t border-line py-8">
              <EventReviews eventId={event.id} />
            </section>
          </div>

          {/* Event information sidebar */}
          <aside className="min-w-0">
            <div className="space-y-4 lg:sticky lg:top-24">
              <Card className="overflow-hidden border border-line bg-panel p-0">
                <div className="border-b border-line bg-white/2.5 px-6 py-5">
                  <p className="text-xs font-bold tracking-[0.18em] text-brand uppercase">
                    Event information
                  </p>
                  <h2 className="mt-1 text-xl font-extrabold text-fg">
                    Plan your visit
                  </h2>
                </div>

                <div className="space-y-6 p-6">
                  <DetailItem
                    icon={<CalendarDays className="size-5" aria-hidden="true" />}
                    label="Date"
                  >
                    <p className="font-bold text-fg">
                      {formatDate(event.startsAt)}
                    </p>
                    <p className="mt-1 text-sm text-muted">
                      {formatTime(event.startsAt)} to{" "}
                      {formatTime(event.endsAt)}
                    </p>
                    <p className="mt-1 text-xs text-muted">
                      All times in Nairobi time.
                    </p>
                  </DetailItem>

                  <div className="h-px bg-line" />

                  <DetailItem
                    icon={<Clock3 className="size-5" aria-hidden="true" />}
                    label="Event hours"
                  >
                    <p className="font-bold text-fg">
                      {formatTime(event.startsAt)} – {formatTime(event.endsAt)}
                    </p>
                    <p className="mt-1 text-sm text-muted">
                      Check the event details for any additional instructions.
                    </p>
                  </DetailItem>

                  <div className="h-px bg-line" />

                  <DetailItem
                    icon={<MapPin className="size-5" aria-hidden="true" />}
                    label="Location"
                  >
                    <p className="font-bold text-fg">{event.venue}</p>
                    <p className="mt-1 text-sm text-muted">
                      {event.city}, {event.country}
                    </p>

                    <a
                      href={mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-3 inline-flex items-center gap-1.5 text-sm font-bold text-brand transition-colors hover:text-white"
                    >
                      Get directions
                      <ArrowUpRight className="size-4" aria-hidden="true" />
                    </a>
                  </DetailItem>
                </div>
              </Card>

              <Card className="border border-line bg-panel p-5">
                <div className="flex items-start gap-3">
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand">
                    <ShieldCheck className="size-5" aria-hidden="true" />
                  </div>

                  <div>
                    <h3 className="font-bold text-fg">
                      Ticket Take It
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed text-muted">
                      Keep your event tickets and booking details accessible
                      through your account.
                    </p>
                  </div>
                </div>
              </Card>

              {tickets.length > 0 && !isAdmin ? (
                <a
                  href="#tickets"
                  className={`${buttonClasses("primary")} hidden w-full justify-center lg:inline-flex`}
                >
                  <Ticket className="size-4" aria-hidden="true" />
                  Explore ticket options
                </a>
              ) : null}
            </div>
          </aside>
        </div>

        {/* Similar events */}
        {related.length > 0 ? (
          <section
            className="mt-14 border-t border-line pt-10 sm:mt-20"
            aria-label="Similar events"
          >
            <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="mb-2 text-xs font-bold tracking-[0.2em] text-brand uppercase">
                  Keep exploring
                </p>
                <h2 className="text-2xl font-extrabold tracking-tight text-fg sm:text-3xl">
                  More experiences
                </h2>
                <p className="mt-2 text-sm text-muted">
                  Discover other events you might enjoy.
                </p>
              </div>

              <Link
                to="/events"
                className="inline-flex items-center gap-1.5 text-sm font-bold text-brand transition-colors hover:text-white"
              >
                Explore all events
                <ArrowUpRight className="size-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {related.map((relatedEvent) => (
                <EventCard key={relatedEvent.id} event={relatedEvent} />
              ))}
            </div>
          </section>
        ) : null}
      </div>
    </main>
  );
}

/* End of file */
