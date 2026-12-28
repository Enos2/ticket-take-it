// ==========================================
// FILE: frontend/src/pages/public/EventDetail.tsx
// PURPOSE: One event: details, organiser, save and share, seat map and ticket selection (not for admins), resale tickets, and similar events.
// ==========================================
import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, CalendarDays, CalendarX2, MapPin, Star } from "lucide-react";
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

  // The seat map. An event without seating simply has no sections. Refreshed often so held seats show up quickly.
  const eventId = event?.id;
  const seatMap = useQuery({
    queryKey: ["seat-map", eventId],
    queryFn: () => api.get<PublicSeatMap>(`/events/${eventId}/seating/map`),
    enabled: Boolean(eventId),
    refetchInterval: 30_000, // pauses while the tab is in the background
  });

  // Remember it for "Recently viewed" on the home page.
  const viewed = event?.slug;
  useEffect(() => {
    if (viewed) recordView(viewed);
  }, [viewed]);

  if (query.isPending) return <PageSpinner />;

  if (query.isError || !event) {
    const notFound = query.error instanceof ApiRequestError && query.error.status === 404;
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        {notFound ? (
          <EmptyState
            icon={<CalendarX2 className="size-6" aria-hidden="true" />}
            title="Event not found"
            text="It may have ended, or the link is wrong."
            action={
              <Link to="/events" className={buttonClasses("secondary")}>
                Back to events
              </Link>
            }
          />
        ) : (
          <Alert>{errorMessage(query.error)}</Alert>
        )}
      </div>
    );
  }

  const tickets = event.ticketTypes.filter((t) => t.isActive);
  const related = similar.data ?? [];
  const timing = eventTiming(event.startsAt, event.endsAt);
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${event.venue}, ${event.city}, ${event.country}`)}`;

  // Ticket types sold by seat are bought on the seat map. The rest are plain tickets.
  const sections = seatMap.data?.sections ?? [];
  const seatedTypeIds = new Set(sections.map((s) => s.ticketType.id));
  const plainTickets = tickets.filter((t) => !seatedTypeIds.has(t.id));

  return (
    <article className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      <EventSchema event={event} />

      <Link to="/events" className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-fg">
        <ArrowLeft className="size-4" aria-hidden="true" />
        All events
      </Link>

      {/* banner */}
      <div className="relative mb-8 aspect-21/9 overflow-hidden rounded-2xl border border-line bg-panel-2">
        {event.bannerUrl ? (
          <img src={event.bannerUrl} alt="" className="size-full object-cover" />
        ) : (
          <div className="flex size-full items-center justify-center bg-[radial-gradient(circle_at_25%_25%,rgba(var(--glow-a),0.35),transparent_60%),radial-gradient(circle_at_80%_80%,rgba(var(--glow-b),0.25),transparent_55%)]">
            <CalendarDays className="size-14 text-gold/70" aria-hidden="true" />
          </div>
        )}
      </div>

      <div className="grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2">
          {timing ? <p className="mb-2 text-sm font-semibold text-gold">{timing}</p> : null}
          <h1 className="text-3xl leading-tight font-extrabold text-fg sm:text-4xl">{event.title}</h1>

          {event.seller ? (
            <p className="mt-2 text-sm text-muted">
              By{" "}
              <Link to={`/organizers/${event.seller.id}`} className="font-semibold text-gold underline-offset-4 hover:underline">
                {event.seller.businessName}
              </Link>
              {event.sellerRating ? (
                <span className="ml-2 inline-flex items-center gap-1">
                  <Star className="size-3.5 fill-gold text-gold" aria-hidden="true" />
                  {event.sellerRating.average.toFixed(1)} ({event.sellerRating.count} {event.sellerRating.count === 1 ? "review" : "reviews"})
                </span>
              ) : null}
            </p>
          ) : null}

          <div className="mt-5 flex flex-wrap items-center gap-2">
            {tickets.length > 0 && !isAdmin ? (
              <a href="#tickets" className={`${buttonClasses("primary")} lg:hidden`}>
                Get tickets
              </a>
            ) : null}
            <HeartButton eventId={event.id} title={event.title} withLabel />
            <ShareButton title={event.title} path={`/events/${event.slug}`} />
            {event.seller ? <FollowButton sellerId={event.seller.id} name={event.seller.businessName} /> : null}
          </div>

          <h2 className="mt-8 mb-2 text-sm font-semibold tracking-widest text-gold uppercase">About this event</h2>
          <p className="text-base leading-relaxed whitespace-pre-line text-muted">{event.description}</p>

          <EventGallery eventId={event.id} />

          <h2 id="tickets" className="mt-10 mb-4 scroll-mt-24 text-sm font-semibold tracking-widest text-gold uppercase">
            Tickets
          </h2>
          {isAdmin ? (
            <Alert variant="info">Admin accounts can't buy or reserve tickets. This protects organisers and buyers from insider interference.</Alert>
          ) : tickets.length === 0 ? (
            <Card className="p-6 text-sm text-muted">Tickets for this event are not on sale yet.</Card>
          ) : seatMap.isPending ? (
            <p className="text-sm text-muted">Loading tickets...</p>
          ) : (
            <div className="space-y-10">
              {seatMap.data && sections.length > 0 ? <SeatPicker event={event} map={seatMap.data} /> : null}
              {plainTickets.length > 0 ? (
                <div>
                  {sections.length > 0 ? <h3 className="mb-3 text-lg font-bold text-fg">General admission</h3> : null}
                  <TicketPicker event={event} tickets={plainTickets} />
                </div>
              ) : null}
            </div>
          )}

          {/* tickets other fans are reselling, when the organiser allows it */}
          {isAdmin ? null : <ResaleListings event={event} />}
        </div>

        {/* details */}
        <aside>
          <Card className="space-y-5 p-6 lg:sticky lg:top-20">
            <div className="flex gap-3">
              <CalendarDays className="mt-0.5 size-5 shrink-0 text-gold" aria-hidden="true" />
              <div>
                <p className="font-semibold text-fg">{formatDate(event.startsAt)}</p>
                <p className="text-sm text-muted">
                  {formatTime(event.startsAt)} to {formatTime(event.endsAt)} (Nairobi time)
                </p>
              </div>
            </div>
            <div className="flex gap-3">
              <MapPin className="mt-0.5 size-5 shrink-0 text-gold" aria-hidden="true" />
              <div>
                <p className="font-semibold text-fg">{event.venue}</p>
                <p className="text-sm text-muted">
                  {event.city}, {event.country}
                </p>
                <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-gold underline">
                  Get directions
                </a>
              </div>
            </div>
          </Card>
        </aside>
      </div>

      <EventReviews eventId={event.id} />

      {related.length > 0 ? (
        <section className="mt-16" aria-label="Similar events">
          <h2 className="mb-6 text-2xl font-bold text-fg">More like this</h2>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((e) => (
              <EventCard key={e.id} event={e} />
            ))}
          </div>
        </section>
      ) : null}
    </article>
  );
}
// ==========================================
// END OF FILE: frontend/src/pages/public/EventDetail.tsx
// ==========================================