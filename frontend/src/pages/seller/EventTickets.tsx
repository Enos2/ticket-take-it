
/*
 * PROJECT: Ticket Take It
 * PATH: frontend/src/pages/seller/EventTickets.tsx
 * STATUS: Seller ticket inventory workspace redesign
 * PURPOSE: Give organisers a clear control panel for ticket products and availability.
 * DETAILED EXPLANATION:
 * Preserves ticket creation, editing, activation, deletion and seating checks.
 * Retains the existing API endpoints, payload types and inventory rules.
 */

import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  Armchair,
  CheckCircle2,
  Clock,
  Pencil,
  Plus,
  Ticket,
  Trash2,
  Users,
} from "lucide-react";

import TicketTypeForm from "../../components/seller/TicketTypeForm";
import Alert from "../../components/ui/Alert";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import EmptyState from "../../components/ui/EmptyState";

import { api, errorMessage } from "../../lib/api";
import { TIER_LABEL, heldForGuests, saleState } from "../../lib/events";
import { formatDateTime, formatMoney } from "../../lib/format";
import { canEditEvent } from "../../lib/seller";
import type { TicketPayload } from "../../lib/seller";
import type { SellerSeatMap } from "../../lib/seating";
import { useInvalidateEvent } from "../../lib/useInvalidateEvent";
import { useManagedEvent } from "../../lib/useManagedEvent";
import { useTitle } from "../../lib/useTitle";
import type { TicketType } from "../../lib/types";

export default function EventTickets() {
  const { event } = useManagedEvent();
  useTitle(`${event.title} · Tickets`);

  const invalidate = useInvalidateEvent();
  const editable = canEditEvent(event);

  const [editing, setEditing] = useState<"new" | TicketType | null>(null);
  const [deleting, setDeleting] = useState<TicketType | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [listError, setListError] = useState<string | null>(null);

  const seating = useQuery({
    queryKey: ["seller-seating", event.id],
    queryFn: () => api.get<SellerSeatMap>(`/events/${event.id}/seating`),
  });

  const seatedTypeIds = new Set(
    (seating.data?.sections ?? []).map((s) => s.ticketType.id),
  );

  const currency = event.ticketTypes[0]?.currency ?? "KES";

  const totalCapacity = event.ticketTypes.reduce(
    (sum, ticket) => sum + ticket.quantity,
    0,
  );

  const totalSold = event.ticketTypes.reduce(
    (sum, ticket) => sum + ticket.sold,
    0,
  );

  const totalActive = event.ticketTypes.filter(
    (ticket) => ticket.isActive,
  ).length;

  const save = useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string | null;
      payload: TicketPayload;
    }) =>
      id
        ? api.patch<TicketType>(
            `/events/${event.id}/tickets/${id}`,
            payload,
          )
        : api.post<TicketType>(
            `/events/${event.id}/tickets`,
            payload,
          ),
    onSuccess: () => {
      invalidate(event);
      setEditing(null);
      setFormError(null);
    },
    onError: (err) => setFormError(errorMessage(err)),
  });

  const toggle = useMutation({
    mutationFn: (ticket: TicketType) =>
      api.patch<TicketType>(
        `/events/${event.id}/tickets/${ticket.id}`,
        { isActive: !ticket.isActive },
      ),
    onSuccess: () => {
      invalidate(event);
      setListError(null);
    },
    onError: (err) => setListError(errorMessage(err)),
  });

  const remove = useMutation({
    mutationFn: (ticket: TicketType) =>
      api.delete(`/events/${event.id}/tickets/${ticket.id}`),
    onSuccess: () => {
      invalidate(event);
      setDeleting(null);
      setListError(null);
    },
    onError: (err) => {
      setDeleting(null);
      setListError(errorMessage(err));
    },
  });

  return (
    <div className="space-y-7">
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#FF5A1F]">
            INVENTORY MANAGEMENT
          </p>
          <h3 className="mt-1 text-2xl font-black text-white">
            Ticket products
          </h3>
          <p className="mt-2 max-w-xl text-sm leading-6 text-white/45">
            Configure ticket categories, pricing, quantities and availability
            for this event.
          </p>
        </div>

        {editable && editing === null ? (
          <Button
            icon={<Plus className="size-4" aria-hidden="true" />}
            onClick={() => {
              setFormError(null);
              setEditing("new");
            }}
          >
            Add ticket type
          </Button>
        ) : null}
      </section>

      <section className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Card className="border border-white/10 bg-black p-4">
          <p className="text-[10px] font-bold uppercase tracking-wider text-white/40">
            Ticket types
          </p>
          <p className="mt-2 text-2xl font-black text-white">
            {event.ticketTypes.length}
          </p>
        </Card>

        <Card className="border border-white/10 bg-black p-4">
          <p className="text-[10px] font-bold uppercase tracking-wider text-white/40">
            Active products
          </p>
          <p className="mt-2 text-2xl font-black text-[#FF5A1F]">
            {totalActive}
          </p>
        </Card>

        <Card className="border border-white/10 bg-black p-4">
          <p className="text-[10px] font-bold uppercase tracking-wider text-white/40">
            Tickets sold
          </p>
          <p className="mt-2 text-2xl font-black text-white">
            {totalSold.toLocaleString()}
          </p>
        </Card>

        <Card className="border border-white/10 bg-black p-4">
          <p className="text-[10px] font-bold uppercase tracking-wider text-white/40">
            Total allocation
          </p>
          <p className="mt-2 text-2xl font-black text-white">
            {totalCapacity.toLocaleString()}
          </p>
        </Card>
      </section>

      {!editable ? (
        <Alert variant="info">
          This event has ended or was cancelled, so its tickets can no longer
          be changed.
        </Alert>
      ) : null}

      {listError ? <Alert>{listError}</Alert> : null}

      {editing !== null ? (
        <section className="rounded-2xl border border-[#FF5A1F]/30 bg-black p-4 sm:p-6">
          <div className="mb-5">
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#FF5A1F]">
              PRODUCT CONFIGURATION
            </p>
            <h3 className="mt-1 text-lg font-black text-white">
              {editing === "new" ? "Create ticket type" : `Edit ${editing.name}`}
            </h3>
          </div>

          <TicketTypeForm
            key={editing === "new" ? "new" : editing.id}
            ticket={editing === "new" ? null : editing}
            currency={currency}
            eventEndsAt={event.endsAt}
            seated={editing !== "new" && seatedTypeIds.has(editing.id)}
            busy={save.isPending}
            error={formError}
            onCancel={() => setEditing(null)}
            onSubmit={(payload) => {
              setFormError(null);
              save.mutate({
                id: editing === "new" ? null : editing.id,
                payload,
              });
            }}
          />
        </section>
      ) : null}

      {event.ticketTypes.length === 0 ? (
        editing === null ? (
          <EmptyState
            icon={<Ticket className="size-6" aria-hidden="true" />}
            title="No ticket types yet"
            text="Add at least one ticket type before you can publish the event."
            action={
              editable ? (
                <Button
                  icon={<Plus className="size-4" aria-hidden="true" />}
                  onClick={() => {
                    setFormError(null);
                    setEditing("new");
                  }}
                >
                  Add ticket type
                </Button>
              ) : undefined
            }
          />
        ) : null
      ) : (
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-sm font-black uppercase tracking-wider text-white">
              Your ticket catalogue
            </h3>
            <span className="text-xs text-white/35">
              {event.ticketTypes.length} products
            </span>
          </div>

          <ul className="space-y-3">
            {event.ticketTypes.map((ticket) => {
              const state = saleState(ticket);
              const kept = heldForGuests(ticket);
              const seated = seatedTypeIds.has(ticket.id);

              const percentSold =
                ticket.quantity > 0
                  ? Math.min(
                      100,
                      Math.round((ticket.sold / ticket.quantity) * 100),
                    )
                  : 0;

              return (
                <li key={ticket.id}>
                  <Card className="overflow-hidden border border-white/10 bg-black">
                    <div className="p-5 sm:p-6">
                      <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-start">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h4 className="text-lg font-black text-white">
                              {ticket.name}
                            </h4>

                            <Badge
                              tone={ticket.tier === "VIP" ? "gold" : "neutral"}
                            >
                              {TIER_LABEL[ticket.tier]}
                            </Badge>

                            {seated ? (
                              <Badge tone="gold">Reserved seating</Badge>
                            ) : null}

                            {!ticket.isActive ? (
                              <Badge tone="brand">Off sale</Badge>
                            ) : null}

                            {ticket.hostReserved > 0 ? (
                              <Badge tone="gold">
                                {ticket.hostReserved} for guests
                              </Badge>
                            ) : null}
                          </div>

                          <p className="mt-3 text-2xl font-black text-[#FF5A1F]">
                            {formatMoney(ticket.priceCents, ticket.currency)}
                          </p>

                          {ticket.description ? (
                            <p className="mt-2 max-w-2xl text-sm leading-6 text-white/45">
                              {ticket.description}
                            </p>
                          ) : null}

                          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-white/45">
                            <span className="flex items-center gap-1.5">
                              <Ticket className="size-3.5 text-[#FF5A1F]" />
                              {ticket.sold} of {ticket.quantity} allocated
                            </span>

                            {kept > 0 ? (
                              <span className="flex items-center gap-1.5">
                                <Users className="size-3.5 text-[#FF5A1F]" />
                                {kept} still kept for guests
                              </span>
                            ) : null}

                            {seated ? (
                              <span className="flex items-center gap-1.5">
                                <Armchair className="size-3.5 text-[#FF5A1F]" />
                                Seat allocation enabled
                              </span>
                            ) : null}
                          </div>

                          <div className="mt-4">
                            <div className="mb-2 flex justify-between text-[10px] font-bold uppercase tracking-wider">
                              <span className="text-white/35">
                                Allocation progress
                              </span>
                              <span className="text-white/70">
                                {percentSold}%
                              </span>
                            </div>

                            <div
                              className="h-2 overflow-hidden rounded-full bg-white/10"
                              aria-hidden="true"
                            >
                              <div
                                className="h-full rounded-full bg-[#FF5A1F]"
                                style={{ width: `${percentSold}%` }}
                              />
                            </div>
                          </div>

                          <div className="mt-4 space-y-1 text-xs text-white/40">
                            {ticket.tier === "EARLY_BIRD" &&
                            ticket.startsAt &&
                            ticket.endsAt ? (
                              <p className="flex items-center gap-2">
                                <Clock className="size-3.5" />
                                Early bird: {formatDateTime(ticket.startsAt)}
                                {" – "}
                                {formatDateTime(ticket.endsAt)}
                                {state === "ended"
                                  ? " (ended)"
                                  : state === "upcoming"
                                    ? " (not started)"
                                    : ""}
                              </p>
                            ) : null}

                            {ticket.isGroup &&
                            ticket.minGroupSize &&
                            ticket.maxGroupSize ? (
                              <p>
                                Group size: {ticket.minGroupSize} to{" "}
                                {ticket.maxGroupSize}
                              </p>
                            ) : null}
                          </div>
                        </div>

                        <div className="flex shrink-0 flex-wrap gap-2 lg:max-w-44 lg:justify-end">
                          {editable ? (
                            <>
                              <Button
                                size="sm"
                                variant="secondary"
                                icon={
                                  <Pencil
                                    className="size-4"
                                    aria-hidden="true"
                                  />
                                }
                                onClick={() => {
                                  setFormError(null);
                                  setEditing(ticket);
                                }}
                              >
                                Edit
                              </Button>

                              <Button
                                size="sm"
                                variant="ghost"
                                loading={
                                  toggle.isPending &&
                                  toggle.variables?.id === ticket.id
                                }
                                onClick={() => toggle.mutate(ticket)}
                              >
                                {ticket.isActive
                                  ? "Take off sale"
                                  : "Put on sale"}
                              </Button>

                              <Button
                                size="sm"
                                variant="ghost"
                                icon={
                                  <Trash2
                                    className="size-4"
                                    aria-hidden="true"
                                  />
                                }
                                onClick={() => setDeleting(ticket)}
                                aria-label={`Delete ${ticket.name}`}
                              />
                            </>
                          ) : (
                            <span className="flex items-center gap-2 text-xs text-white/40">
                              <CheckCircle2 className="size-4" />
                              Read only
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-white/2 px-5 py-3">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-white/35">
                        {ticket.isActive ? "Available for sale" : "Not available"}
                      </span>

                      <span className="text-xs font-semibold text-white/50">
                        {formatMoney(ticket.priceCents, ticket.currency)} per
                        ticket
                      </span>
                    </div>
                  </Card>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {event.ticketTypes.length > 0 ? (
        <section className="grid gap-3 md:grid-cols-2">
          <Card className="border border-white/10 bg-black p-5">
            <div className="flex items-start gap-3">
              <Users
                className="mt-0.5 size-5 text-[#FF5A1F]"
                aria-hidden="true"
              />
              <div>
                <h3 className="text-sm font-bold text-white">
                  Guest and sponsor tickets
                </h3>
                <p className="mt-1 text-xs leading-5 text-white/45">
                  Keep some tickets off public sale and allocate them to
                  guests or sponsors.
                </p>
                <Link
                  to={`/seller/events/${event.id}/guests`}
                  className="mt-3 inline-flex text-xs font-bold text-[#FF5A1F] hover:text-white"
                >
                  Manage guests
                </Link>
              </div>
            </div>
          </Card>

          <Card className="border border-white/10 bg-black p-5">
            <div className="flex items-start gap-3">
              <Armchair
                className="mt-0.5 size-5 text-[#FF5A1F]"
                aria-hidden="true"
              />
              <div>
                <h3 className="text-sm font-bold text-white">
                  Reserved seating
                </h3>
                <p className="mt-1 text-xs leading-5 text-white/45">
                  Create a seat layout and connect ticket types to seat
                  sections.
                </p>
                <Link
                  to={`/seller/events/${event.id}/seating`}
                  className="mt-3 inline-flex text-xs font-bold text-[#FF5A1F] hover:text-white"
                >
                  Configure seating
                </Link>
              </div>
            </div>
          </Card>
        </section>
      ) : null}

      <ConfirmDialog
        open={deleting !== null}
        title={`Delete ${deleting?.name ?? "this ticket type"}?`}
        confirmLabel="Delete"
        danger
        loading={remove.isPending}
        onConfirm={() => deleting && remove.mutate(deleting)}
        onCancel={() => setDeleting(null)}
      >
        <p>
          It is removed for good. This only works for a ticket type nobody has
          ordered.
        </p>
        <p>
          If people already ordered it, take it off sale instead. A ticket
          type used by a seat layout must be removed from the layout first.
        </p>
      </ConfirmDialog>
    </div>
  );
}

/*
 * END OF FILE: frontend/src/pages/seller/EventTickets.tsx
 */
