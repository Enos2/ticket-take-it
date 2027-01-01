
/*
 * PROJECT: Ticket Take It
 * PATH: frontend/src/pages/user/MyTickets.tsx
 * STATUS: PURE CONTRAST TICKET WALLET REDESIGN
 * PURPOSE: Present a customer's tickets in a clear, organised wallet.
 * DETAILED EXPLANATION:
 * - Applies the approved pure black, white and electric orange identity.
 * - Keeps upcoming and past ticket groups, event search and ticket counts.
 * - Preserves incoming transfer notifications.
 * - Preserves outgoing transfer, resale listing and resale eligibility lookups.
 * - Keeps QR codes, PDF downloads, directions and calendar actions in TicketCard.
 * - Does not change API endpoints or ticket business rules.
 */

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Ticket, Search, CalendarDays, Clock3 } from "lucide-react";
import ResaleControls from "../../components/ResaleControls";
import TicketCard from "../../components/TicketCard";
import TransferControls from "../../components/TransferControls";
import Alert from "../../components/ui/Alert";
import Button from "../../components/ui/Button";
import EmptyState from "../../components/ui/EmptyState";
import SearchInput from "../../components/ui/SearchInput";
import { PageSpinner } from "../../components/ui/Spinner";
import { buttonClasses } from "../../components/ui/styles";
import { api, errorMessage } from "../../lib/api";
import { useNow } from "../../lib/useNow";
import { formatDateTime } from "../../lib/format";
import { seatLabel } from "../../lib/seating";
import { useTitle } from "../../lib/useTitle";
import type { MyListing, MyResale, ResaleOption } from "../../lib/resale";
import type { TransferView, TransferableTicket, TransfersOverview } from "../../lib/transfers";
import type { EventBrief } from "../../lib/types";

interface Group {
  event: EventBrief;
  tickets: TransferableTicket[];
}

interface Lookups {
  pendingTransfer: Map<string, TransferView>;
  openListing: Map<string, MyListing>;
  resaleOption: Map<string, ResaleOption>;
}

function groupByEvent(tickets: TransferableTicket[]): Group[] {
  const groups = new Map<string, Group>();

  for (const ticket of tickets) {
    const existing = groups.get(ticket.event.id);

    if (existing) {
      existing.tickets.push(ticket);
    } else {
      groups.set(ticket.event.id, {
        event: ticket.event,
        tickets: [ticket],
      });
    }
  }

  return [...groups.values()];
}

function GroupSection({
  group,
  lookups,
}: {
  group: Group;
  lookups: Lookups;
}) {
  const { event } = group;

  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-2 border-b border-line pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="mb-1 text-xs font-bold tracking-[0.2em] text-brand uppercase">
            Event
          </p>

          <h3 className="text-xl font-extrabold leading-tight text-fg sm:text-2xl">
            <Link
              to={`/events/${event.slug}`}
              className="transition-colors hover:text-brand"
            >
              {event.title}
            </Link>
          </h3>

          <p className="mt-2 text-sm text-muted">
            {formatDateTime(event.startsAt)}
          </p>

          <p className="mt-1 text-sm text-muted">
            {event.venue}, {event.city}
          </p>
        </div>

        <span className="w-fit rounded-full border border-line px-3 py-1 text-xs font-semibold text-muted">
          {group.tickets.length}{" "}
          {group.tickets.length === 1 ? "ticket" : "tickets"}
        </span>
      </div>

      <div className="space-y-5">
        {group.tickets.map((ticket) => {
          const listing = lookups.openListing.get(ticket.id);
          const option = lookups.resaleOption.get(ticket.id);

          return (
            <TicketCard
              key={ticket.id}
              ticketId={ticket.id}
              code={ticket.code}
              status={ticket.status}
              ticketName={ticket.ticketType.name}
              eventTitle={event.title}
              startsAt={event.startsAt}
              endsAt={event.endsAt}
              venue={`${event.venue}, ${event.city}`}
              seat={ticket.seat ? seatLabel(ticket.seat) : undefined}
              orderReference={ticket.order.reference}
              usedAt={ticket.usedAt}
              footer={
                listing ? (
                  <ResaleControls
                    ticketId={ticket.id}
                    listing={listing}
                    option={option}
                  />
                ) : (
                  <div className="space-y-4">
                    <TransferControls
                      ticket={ticket}
                      pending={lookups.pendingTransfer.get(ticket.id)}
                    />

                    {option ? (
                      <div className="border-t border-line pt-4">
                        <ResaleControls
                          ticketId={ticket.id}
                          listing={undefined}
                          option={option}
                        />
                      </div>
                    ) : null}
                  </div>
                )
              }
            />
          );
        })}
      </div>
    </section>
  );
}

export default function MyTickets() {
  useTitle("My tickets");

  const now = useNow();
  const [search, setSearch] = useState("");

  const query = useQuery({
    queryKey: ["my-tickets"],
    queryFn: () => api.get<TransferableTicket[]>("/orders/my-tickets"),
  });

  const transfers = useQuery({
    queryKey: ["transfers"],
    queryFn: () => api.get<TransfersOverview>("/transfers"),
  });

  const resale = useQuery({
    queryKey: ["resale-mine"],
    queryFn: () => api.get<MyResale>("/resale/mine"),
  });

  if (query.isPending) {
    return <PageSpinner />;
  }

  if (query.isError) {
    return (
      <div className="space-y-4">
        <Alert>{errorMessage(query.error)}</Alert>

        <Button
          variant="secondary"
          onClick={() => void query.refetch()}
        >
          Try again
        </Button>
      </div>
    );
  }

  const tickets = query.data;

  const lookups: Lookups = {
    pendingTransfer: new Map(
      (transfers.data?.outgoing ?? []).map((transfer) => [
        transfer.ticket.id,
        transfer,
      ]),
    ),

    openListing: new Map(
      (resale.data?.listings ?? [])
        .filter(
          (listing) =>
            listing.status === "ACTIVE" ||
            listing.status === "RESERVED",
        )
        .map((listing) => [listing.ticketId, listing]),
    ),

    resaleOption: new Map(
      (resale.data?.options ?? []).map((option) => [
        option.ticketId,
        option,
      ]),
    ),
  };

  const waitingForMe = transfers.data?.incoming.length ?? 0;

  const incomingNotice =
    waitingForMe > 0 ? (
      <Alert variant="info">
        Someone sent you{" "}
        {waitingForMe === 1 ? "a ticket" : `${waitingForMe} tickets`}.{" "}
        <Link
          to="/account/transfers"
          className="font-semibold underline underline-offset-4"
        >
          Review your transfers
        </Link>
      </Alert>
    ) : null;

  if (tickets.length === 0) {
    return (
      <div className="space-y-8">
        {incomingNotice}

        <div className="border-b border-line pb-6">
          <p className="text-xs font-bold tracking-[0.22em] text-brand uppercase">
            Your wallet
          </p>

          <h2 className="mt-2 text-3xl font-black tracking-tight text-fg">
            My tickets
          </h2>

          <p className="mt-2 max-w-xl text-sm leading-6 text-muted">
            Your event tickets will be stored here. When you book an event,
            you can access its ticket and entrance QR code from this page.
          </p>
        </div>

        <EmptyState
          icon={<Ticket className="size-6" aria-hidden="true" />}
          title="Your wallet is empty"
          text="You have not purchased any tickets yet. Explore upcoming events and find something worth showing up for."
          action={
            <Link to="/events" className={buttonClasses("primary")}>
              Explore events
            </Link>
          }
        />
      </div>
    );
  }

  const term = search.trim().toLowerCase();

  const matching = term
    ? tickets.filter((ticket) =>
        `${ticket.event.title} ${ticket.event.venue} ${ticket.event.city} ${ticket.order.reference}`
          .toLowerCase()
          .includes(term),
      )
    : tickets;

  const isCurrent = (ticket: TransferableTicket) =>
    ticket.status !== "VOID" &&
    ticket.event.status !== "CANCELLED" &&
    new Date(ticket.event.endsAt).getTime() >= now;

  const upcoming = groupByEvent(matching.filter(isCurrent)).sort(
    (a, b) =>
      new Date(a.event.startsAt).getTime() -
      new Date(b.event.startsAt).getTime(),
  );

  const past = groupByEvent(matching.filter((ticket) => !isCurrent(ticket))).sort(
    (a, b) =>
      new Date(b.event.startsAt).getTime() -
      new Date(a.event.startsAt).getTime(),
  );

  const upcomingCount = upcoming.reduce(
    (total, group) => total + group.tickets.length,
    0,
  );

  const pastCount = past.reduce(
    (total, group) => total + group.tickets.length,
    0,
  );

  return (
    <div className="space-y-10">
      {incomingNotice}

      <header className="relative overflow-hidden border-b border-line pb-7">
        <p className="text-xs font-bold tracking-[0.22em] text-brand uppercase">
          Your wallet
        </p>

        <div className="mt-3 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-3xl font-black tracking-tight text-fg sm:text-4xl">
              My tickets<span className="text-brand">.</span>
            </h2>

            <p className="mt-2 max-w-xl text-sm leading-6 text-muted">
              Everything you need for the events you are attending. Open a
              ticket to access its QR code, download or sharing options.
            </p>
          </div>

          <Link
            to="/events"
            className={buttonClasses("secondary", "sm")}
          >
            Find more events
          </Link>
        </div>

        <div className="mt-7 grid grid-cols-2 gap-3 sm:max-w-md">
          <div className="border border-line bg-black p-4">
            <div className="flex items-center gap-2 text-brand">
              <CalendarDays className="size-4" aria-hidden="true" />
              <span className="text-xs font-bold uppercase tracking-wider">
                Upcoming
              </span>
            </div>

            <p className="mt-2 text-3xl font-black tabular-nums text-fg">
              {upcomingCount}
            </p>
          </div>

          <div className="border border-line bg-black p-4">
            <div className="flex items-center gap-2 text-muted">
              <Clock3 className="size-4" aria-hidden="true" />
              <span className="text-xs font-bold uppercase tracking-wider">
                Past
              </span>
            </div>

            <p className="mt-2 text-3xl font-black tabular-nums text-fg">
              {pastCount}
            </p>
          </div>
        </div>
      </header>

      {tickets.length > 3 ? (
        <div className="max-w-lg">
          <SearchInput
            label="Search your tickets"
            value={search}
            onChange={setSearch}
            placeholder="Search by event, venue or order reference"
          />
        </div>
      ) : null}

      {matching.length === 0 ? (
        <div className="border border-line p-6 sm:p-8">
          <div className="flex items-start gap-3">
            <Search
              className="mt-1 size-5 shrink-0 text-brand"
              aria-hidden="true"
            />

            <div>
              <h3 className="font-bold text-fg">
                No matching tickets
              </h3>

              <p className="mt-1 text-sm text-muted">
                Try another event name, venue or order reference.
              </p>

              <button
                type="button"
                onClick={() => setSearch("")}
                className="mt-4 text-sm font-bold text-brand underline underline-offset-4"
              >
                Clear search
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {upcoming.length > 0 ? (
        <div className="space-y-8">
          <div className="flex items-center justify-between border-b border-line pb-3">
            <div>
              <p className="text-xs font-bold tracking-[0.2em] text-brand uppercase">
                Coming up
              </p>

              <h3 className="mt-1 text-xl font-extrabold text-fg">
                Upcoming events
              </h3>
            </div>

            <span className="text-sm font-semibold text-muted">
              {upcomingCount} {upcomingCount === 1 ? "ticket" : "tickets"}
            </span>
          </div>

          <div className="space-y-12">
            {upcoming.map((group) => (
              <GroupSection
                key={group.event.id}
                group={group}
                lookups={lookups}
              />
            ))}
          </div>
        </div>
      ) : null}

      {past.length > 0 ? (
        <details
          key={term ? "searching" : "idle"}
          open={Boolean(term)}
          className="border-t border-line pt-6"
        >
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4">
            <div>
              <p className="text-xs font-bold tracking-[0.2em] text-muted uppercase">
                Your history
              </p>

              <h3 className="mt-1 text-xl font-extrabold text-fg">
                Past and cancelled
              </h3>
            </div>

            <span className="rounded-full border border-line px-3 py-1 text-xs font-bold text-muted">
              {pastCount}
            </span>
          </summary>

          <div className="mt-8 space-y-12">
            {past.map((group) => (
              <GroupSection
                key={group.event.id}
                group={group}
                lookups={lookups}
              />
            ))}
          </div>
        </details>
      ) : null}
    </div>
  );
}

/*
 * END OF FILE: frontend/src/pages/user/MyTickets.tsx
 */
