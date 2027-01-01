
/*
 * PROJECT: Ticket Take It
 * PATH: frontend/src/pages/seller/SellerDashboard.tsx
 * STATUS: Organiser dashboard redesign
 * PURPOSE: Give sellers a business-focused event portfolio and management home.
 * DETAILED EXPLANATION:
 * Retains the existing seller events API, pagination, status filters,
 * event capacity calculations and event-management routes.
 * Uses the approved black, white and electric-orange visual identity.
 */

import { useState } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import {
  CalendarDays,
  ChevronRight,
  MapPin,
  Plus,
  Ticket,
} from "lucide-react";

import SellerOverview from "../../components/seller/SellerOverview";
import Alert from "../../components/ui/Alert";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import Chips from "../../components/ui/Chips";
import EmptyState from "../../components/ui/EmptyState";
import { PageSpinner } from "../../components/ui/Spinner";
import { buttonClasses } from "../../components/ui/styles";

import { api, errorMessage } from "../../lib/api";
import { formatDateTime } from "../../lib/format";
import { displayStatus } from "../../lib/seller";
import { useTitle } from "../../lib/useTitle";
import type {
  EventStatus,
  SellerEventListItem,
} from "../../lib/types";

const PAGE_SIZE = 12;

const FILTERS: {
  label: string;
  value: "" | EventStatus;
}[] = [
  { label: "All events", value: "" },
  { label: "Drafts", value: "DRAFT" },
  { label: "On sale", value: "PUBLISHED" },
  { label: "In review", value: "PENDING_REVIEW" },
  { label: "Needs changes", value: "REJECTED" },
  { label: "Taken down", value: "TAKEN_DOWN" },
  { label: "Cancelled", value: "CANCELLED" },
];

function EventRow({
  event,
}: {
  event: SellerEventListItem;
}) {
  const status = displayStatus(event);

  const capacity = event.ticketTypes.reduce(
    (sum, ticket) => sum + ticket.quantity,
    0,
  );

  const taken = event.ticketTypes.reduce(
    (sum, ticket) => sum + ticket.sold,
    0,
  );

  const percent =
    capacity > 0
      ? Math.min(100, Math.round((taken / capacity) * 100))
      : 0;

  return (
    <li>
      <Link
        to={`/seller/events/${event.id}`}
        className="group grid overflow-hidden rounded-xl border border-white/10 bg-black transition-colors hover:border-[#FF5A1F]/60 sm:grid-cols-[180px_minmax(0,1fr)_auto]"
      >
        <div className="relative hidden min-h-36 overflow-hidden bg-white/4 sm:block">
          {event.bannerUrl ? (
            <img
              src={event.bannerUrl}
              alt=""
              loading="lazy"
              className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            />
          ) : (
            <div className="flex size-full min-h-36 items-center justify-center">
              <Ticket
                className="size-9 text-white/20"
                aria-hidden="true"
              />
            </div>
          )}

          <div className="absolute inset-x-0 bottom-0 h-1 bg-[#FF5A1F]" />
        </div>

        <div className="min-w-0 p-5">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="truncate font-bold text-white">
              {event.title}
            </h3>
            <Badge tone={status.tone}>{status.label}</Badge>
          </div>

          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-xs text-white/50">
            <span className="flex items-center gap-1.5">
              <CalendarDays
                className="size-3.5 text-[#FF5A1F]"
                aria-hidden="true"
              />
              {formatDateTime(event.startsAt)}
            </span>

            <span className="flex items-center gap-1.5">
              <MapPin
                className="size-3.5 text-[#FF5A1F]"
                aria-hidden="true"
              />
              {event.venue}, {event.city}
            </span>
          </div>

          {event.ticketTypes.length === 0 ? (
            <p className="mt-4 text-xs font-semibold text-[#FF5A1F]">
              No tickets configured. Add ticket types to prepare this event.
            </p>
          ) : (
            <div className="mt-4 max-w-lg">
              <div className="mb-2 flex items-center justify-between gap-3 text-xs">
                <span className="text-white/45">
                  Tickets sold or held
                </span>
                <span className="font-semibold tabular-nums text-white">
                  {taken.toLocaleString()} / {capacity.toLocaleString()}
                </span>
              </div>

              <div
                className="h-1.5 overflow-hidden rounded-full bg-white/10"
                role="progressbar"
                aria-valuenow={percent}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Tickets sold or held"
              >
                <div
                  className="h-full rounded-full bg-[#FF5A1F] transition-all"
                  style={{ width: `${percent}%` }}
                />
              </div>
            </div>
          )}
        </div>

        <div className="hidden items-center justify-center px-5 sm:flex">
          <ChevronRight
            className="size-5 text-white/30 transition-colors group-hover:text-[#FF5A1F]"
            aria-hidden="true"
          />
        </div>
      </Link>
    </li>
  );
}

export default function SellerDashboard() {
  useTitle("Seller workspace");

  const [filter, setFilter] = useState<"" | EventStatus>("");

  const query = useInfiniteQuery({
    queryKey: ["seller-events", filter],
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      api.list<SellerEventListItem>(
        `/sellers/events?page=${pageParam}&limit=${PAGE_SIZE}${filter ? `&status=${filter}` : ""}`,
      ),
    getNextPageParam: (last) =>
      last.meta.page * last.meta.limit < last.meta.total
        ? last.meta.page + 1
        : undefined,
  });

  const events =
    query.data?.pages.flatMap((page) => page.items) ?? [];

  const totalEvents = query.data?.pages[0]?.meta.total;

  return (
    <div className="space-y-8">
      <SellerOverview />

      <section aria-labelledby="seller-events-heading">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#FF5A1F]">
              Event portfolio
            </p>

            <h2
              id="seller-events-heading"
              className="mt-1 text-2xl font-black text-white"
            >
              Your events
            </h2>

            <p className="mt-1 text-sm text-white/45">
              {totalEvents === undefined
                ? "Manage your event listings and ticket inventory."
                : `${totalEvents} event${totalEvents === 1 ? "" : "s"} in your portfolio`}
            </p>
          </div>

          <Link
            to="/seller/events/new"
            className={buttonClasses("primary")}
          >
            <Plus className="size-4" aria-hidden="true" />
            Create event
          </Link>
        </div>

        <Card className="mb-5 border border-white/10 bg-black p-3 sm:p-4">
          <Chips
            label="Filter events"
            options={FILTERS}
            value={filter}
            onChange={setFilter}
          />
        </Card>

        {query.isPending ? (
          <PageSpinner />
        ) : query.isError ? (
          <div className="space-y-4">
            <Alert>{errorMessage(query.error)}</Alert>

            <Button
              variant="secondary"
              onClick={() => void query.refetch()}
            >
              Try again
            </Button>
          </div>
        ) : events.length === 0 ? (
          <Card className="border border-white/10 bg-black p-8">
            <EmptyState
              icon={
                <CalendarDays
                  className="size-6"
                  aria-hidden="true"
                />
              }
              title={
                filter
                  ? "No events match this filter"
                  : "Your event portfolio is empty"
              }
              text={
                filter
                  ? undefined
                  : "Create your first event, configure ticket types and submit it for review."
              }
              action={
                filter ? undefined : (
                  <Link
                    to="/seller/events/new"
                    className={buttonClasses("primary")}
                  >
                    <Plus className="size-4" aria-hidden="true" />
                    Create your first event
                  </Link>
                )
              }
            />
          </Card>
        ) : (
          <>
            <ul className="space-y-3">
              {events.map((event) => (
                <EventRow key={event.id} event={event} />
              ))}
            </ul>

            {query.hasNextPage ? (
              <div className="mt-7 flex justify-center">
                <Button
                  variant="secondary"
                  loading={query.isFetchingNextPage}
                  onClick={() => void query.fetchNextPage()}
                >
                  Load more events
                </Button>
              </div>
            ) : null}
          </>
        )}
      </section>
    </div>
  );
}

/*
 * END OF FILE: frontend/src/pages/seller/SellerDashboard.tsx
 */
