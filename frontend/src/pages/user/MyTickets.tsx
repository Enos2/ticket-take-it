// ==========================================
// FILE: frontend/src/pages/user/MyTickets.tsx
// PURPOSE: All of a person's tickets with QR codes and seats, upcoming events first, with search and ways to send a ticket or sell it.
// ==========================================
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Ticket } from "lucide-react";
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

// What can be done with the tickets, looked up by ticket.
interface Lookups {
  pendingTransfer: Map<string, TransferView>;
  openListing: Map<string, MyListing>;
  resaleOption: Map<string, ResaleOption>;
}

function groupByEvent(tickets: TransferableTicket[]): Group[] {
  const groups = new Map<string, Group>();
  for (const ticket of tickets) {
    const existing = groups.get(ticket.event.id);
    if (existing) existing.tickets.push(ticket);
    else groups.set(ticket.event.id, { event: ticket.event, tickets: [ticket] });
  }
  return [...groups.values()];
}

function GroupSection({ group, lookups }: { group: Group; lookups: Lookups }) {
  const { event } = group;
  return (
    <section>
      <div className="mb-3">
        <h3 className="text-lg font-bold text-fg">
          <Link to={`/events/${event.slug}`} className="hover:text-gold">
            {event.title}
          </Link>
        </h3>
        <p className="text-sm text-muted">
          {formatDateTime(event.startsAt)} · {event.venue}, {event.city}
        </p>
      </div>
      <div className="space-y-4">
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
                // A ticket that is for sale cannot also be transferred.
                listing ? (
                  <ResaleControls ticketId={ticket.id} listing={listing} option={option} />
                ) : (
                  <div className="space-y-4">
                    <TransferControls ticket={ticket} pending={lookups.pendingTransfer.get(ticket.id)} />
                    {option ? (
                      <div className="border-t border-line pt-4">
                        <ResaleControls ticketId={ticket.id} listing={undefined} option={option} />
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
  const now = useNow(); // so a ticket moves to "past" when its event ends, without reading the clock while drawing
  const [search, setSearch] = useState("");

  const query = useQuery({
    queryKey: ["my-tickets"],
    queryFn: () => api.get<TransferableTicket[]>("/orders/my-tickets"),
  });

  // Tickets I already sent to someone, so each one can show "waiting for an answer".
  const transfers = useQuery({
    queryKey: ["transfers"],
    queryFn: () => api.get<TransfersOverview>("/transfers"),
  });

  // Tickets I listed for resale, and the tickets I am allowed to list.
  const resale = useQuery({
    queryKey: ["resale-mine"],
    queryFn: () => api.get<MyResale>("/resale/mine"),
  });

  if (query.isPending) return <PageSpinner />;

  if (query.isError) {
    return (
      <div className="space-y-4">
        <Alert>{errorMessage(query.error)}</Alert>
        <Button variant="secondary" onClick={() => void query.refetch()}>
          Try again
        </Button>
      </div>
    );
  }

  const tickets = query.data;
  const lookups: Lookups = {
    pendingTransfer: new Map((transfers.data?.outgoing ?? []).map((t) => [t.ticket.id, t])),
    openListing: new Map(
      (resale.data?.listings ?? []).filter((l) => l.status === "ACTIVE" || l.status === "RESERVED").map((l) => [l.ticketId, l])
    ),
    resaleOption: new Map((resale.data?.options ?? []).map((o) => [o.ticketId, o])),
  };
  const waitingForMe = transfers.data?.incoming.length ?? 0;

  const incomingNotice =
    waitingForMe > 0 ? (
      <Alert variant="info">
        Someone sent you {waitingForMe === 1 ? "a ticket" : `${waitingForMe} tickets`}.{" "}
        <Link to="/account/transfers" className="font-semibold underline underline-offset-4">
          See transfers
        </Link>
      </Alert>
    ) : null;

  if (tickets.length === 0) {
    return (
      <div className="space-y-6">
        {incomingNotice}
        <EmptyState
          icon={<Ticket className="size-6" aria-hidden="true" />}
          title="No tickets yet"
          text="Once you buy tickets, they appear here with a QR code for the entrance."
          action={
            <Link to="/events" className={buttonClasses("primary")}>
              Browse events
            </Link>
          }
        />
      </div>
    );
  }

  const term = search.trim().toLowerCase();
  const matching = term
    ? tickets.filter((t) => `${t.event.title} ${t.event.venue} ${t.event.city} ${t.order.reference}`.toLowerCase().includes(term))
    : tickets;

  const isCurrent = (t: TransferableTicket) =>
    t.status !== "VOID" && t.event.status !== "CANCELLED" && new Date(t.event.endsAt).getTime() >= now;

  const upcoming = groupByEvent(matching.filter(isCurrent)).sort(
    (a, b) => new Date(a.event.startsAt).getTime() - new Date(b.event.startsAt).getTime()
  );
  const past = groupByEvent(matching.filter((t) => !isCurrent(t))).sort(
    (a, b) => new Date(b.event.startsAt).getTime() - new Date(a.event.startsAt).getTime()
  );

  return (
    <div className="space-y-12">
      {incomingNotice}

      {tickets.length > 3 ? (
        <div className="max-w-md">
          <SearchInput label="Search tickets" value={search} onChange={setSearch} placeholder="Event, venue or order reference" />
        </div>
      ) : null}

      {matching.length === 0 ? <p className="text-sm text-muted">No tickets match your search.</p> : null}

      {upcoming.length > 0 ? (
        <div className="space-y-10">
          <h2 className="text-sm font-semibold tracking-widest text-gold uppercase">Upcoming</h2>
          {upcoming.map((group) => (
            <GroupSection key={group.event.id} group={group} lookups={lookups} />
          ))}
        </div>
      ) : null}

      {past.length > 0 ? (
        // Opens by itself while searching, so a match is never hidden.
        <details key={term ? "searching" : "idle"} open={Boolean(term)}>
          <summary className="cursor-pointer text-sm font-semibold tracking-widest text-muted uppercase">
            Past and cancelled ({past.reduce((sum, g) => sum + g.tickets.length, 0)})
          </summary>
          <div className="mt-6 space-y-10">
            {past.map((group) => (
              <GroupSection key={group.event.id} group={group} lookups={lookups} />
            ))}
          </div>
        </details>
      ) : null}
    </div>
  );
}
// ==========================================
// END OF FILE: frontend/src/pages/user/MyTickets.tsx
// ==========================================