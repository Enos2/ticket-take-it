/*
 * PROJECT: Ticket Take It
 * PATH: frontend/src/components/TicketPicker.tsx
 * STATUS: PURE CONTRAST TICKET SELECTION REDESIGN
 * PURPOSE: Provide a clear, accessible ticket-selection and purchase interface.
 * DETAILED EXPLANATION:
 * - Preserves ticket availability, group-ticket rules and quantity limits.
 * - Preserves promo-code validation and discount calculations.
 * - Preserves order creation, login redirection and checkout navigation.
 * - Preserves sold-out handling and waitlist functionality.
 * - Uses black, white and electric orange as the visual palette.
 */

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocation, useNavigate } from "react-router-dom";
import { Clock, Minus, Plus, Users } from "lucide-react";

import { api, errorMessage } from "../lib/api";
import { useAuth } from "../lib/authStore";
import { cx } from "../lib/cx";
import {
  TIER_LABEL,
  availableNow,
  isEventOver,
  saleState,
} from "../lib/events";
import { formatDateTime, formatMoney } from "../lib/format";

import type { PromoCheck } from "../lib/promos";
import type { EventSummary, Order, TicketType } from "../lib/types";

import Alert from "./ui/Alert";
import Badge from "./ui/Badge";
import Button from "./ui/Button";
import Card from "./ui/Card";
import PromoCodeInput from "./PromoCodeInput";
import WaitlistPanel from "./WaitlistPanel";

// The server allows up to 100. Twenty is plenty for one tap-and-go purchase.
const MAX_PER_TICKET = 20;

interface Row {
  ticket: TicketType;
  state: "open" | "upcoming" | "ended";
  left: number;
  min: number;
  max: number;
}

function buildRow(event: EventSummary, ticket: TicketType): Row {
  const left = availableNow(event, ticket);
  const grouped = ticket.isGroup && ticket.minGroupSize && ticket.maxGroupSize;

  return {
    ticket,
    state: saleState(ticket),
    left,
    min: grouped ? (ticket.minGroupSize as number) : 1,
    max: grouped
      ? Math.min(ticket.maxGroupSize as number, left)
      : Math.min(left, MAX_PER_TICKET),
  };
}

interface TicketPickerProps {
  event: EventSummary;
  tickets: TicketType[];
}

export default function TicketPicker({
  event,
  tickets,
}: TicketPickerProps) {
  const user = useAuth((s) => s.user);
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();

  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [error, setError] = useState<string | null>(null);
  const [promo, setPromo] = useState<PromoCheck | null>(null);

  const over = isEventOver(event);
  const rows = tickets.map((ticket) => buildRow(event, ticket));
  const qty = (row: Row) => quantities[row.ticket.id] ?? 0;

  const soldOutEvent =
    event.status === "SOLD_OUT" || rows.every((row) => row.left === 0);

  const selected = rows.filter((row) => qty(row) > 0);
  const totalCents = selected.reduce(
    (sum, row) => sum + row.ticket.priceCents * qty(row),
    0,
  );
  const ticketCount = selected.reduce((sum, row) => sum + qty(row), 0);
  const currency = tickets[0]?.currency ?? "KES";
  const discountCents = promo?.discountCents ?? 0;
  const payableCents = totalCents - discountCents;

  const outOfRange = selected.some(
    (row) => qty(row) > row.max || qty(row) < row.min,
  );

  const createOrder = useMutation({
    mutationFn: (body: {
      items: { ticketTypeId: string; quantity: number }[];
      promoCode?: string;
    }) => api.post<Order>("/orders", body),
    onSuccess: (order) => {
      void queryClient.invalidateQueries({
        queryKey: ["event", event.slug],
      });
      void queryClient.invalidateQueries({ queryKey: ["events"] });
      void queryClient.invalidateQueries({ queryKey: ["my-orders"] });

      navigate(
        order.status === "PAID"
          ? `/account/orders/${order.id}?paid=1`
          : `/checkout/${order.id}`,
      );
    },
    onError: (err) => {
      setError(errorMessage(err));
      void queryClient.invalidateQueries({
        queryKey: ["event", event.slug],
      });
    },
  });

  function change(row: Row, delta: 1 | -1) {
    setError(null);
    setPromo(null);

    setQuantities((prev) => {
      const current = prev[row.ticket.id] ?? 0;
      const next =
        delta > 0
          ? current === 0
            ? row.min
            : current + 1
          : current <= row.min
            ? 0
            : current - 1;

      if (next > row.max) return prev;

      return { ...prev, [row.ticket.id]: next };
    });
  }

  function submit() {
    setError(null);

    if (!user) {
      navigate("/login", { state: { from: location.pathname } });
      return;
    }

    createOrder.mutate({
      items: selected.map((row) => ({
        ticketTypeId: row.ticket.id,
        quantity: qty(row),
      })),
      promoCode: promo?.code,
    });
  }

  const buttonLabel = !user
    ? "Sign in to continue"
    : payableCents === 0
      ? "Get your free tickets"
      : `Continue to checkout (${formatMoney(payableCents, currency)})`;

  return (
    <div className="space-y-5">
      <ul className="space-y-3">
        {rows.map((row) => {
          const { ticket, left } = row;
          const q = qty(row);
          const soldOut = left === 0;
          const tooFewForGroup = !soldOut && row.max < row.min;
          const buyable =
            !over && row.state === "open" && !soldOut && !tooFewForGroup;

          return (
            <li
              key={ticket.id}
              className={cx(
                "border bg-black p-5 transition-colors",
                q > 0
                  ? "border-brand"
                  : "border-white/15 hover:border-white/35",
              )}
            >
              <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-extrabold text-white">
                      {ticket.name}
                    </h3>
                    <Badge
                      tone={ticket.tier === "VIP" ? "brand" : "neutral"}
                    >
                      {TIER_LABEL[ticket.tier]}
                    </Badge>
                    {q > 0 ? (
                      <span className="border border-brand/60 px-2 py-0.5 text-[10px] font-bold tracking-wider text-brand uppercase">
                        Selected
                      </span>
                    ) : null}
                  </div>

                  {ticket.description ? (
                    <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
                      {ticket.description}
                    </p>
                  ) : null}

                  <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted">
                    {ticket.tier === "EARLY_BIRD" &&
                    ticket.endsAt &&
                    row.state === "open" ? (
                      <span className="flex items-center gap-1.5">
                        <Clock
                          className="size-3.5 text-brand"
                          aria-hidden="true"
                        />
                        Early bird price until {formatDateTime(ticket.endsAt)}
                      </span>
                    ) : null}

                    {ticket.isGroup &&
                    ticket.minGroupSize &&
                    ticket.maxGroupSize ? (
                      <span className="flex items-center gap-1.5">
                        <Users
                          className="size-3.5 text-brand"
                          aria-hidden="true"
                        />
                        Groups of {ticket.minGroupSize} to{" "}
                        {ticket.maxGroupSize}
                      </span>
                    ) : null}

                    {buyable && left <= 10 ? (
                      <span className="font-bold text-brand">
                        Only {left} left
                      </span>
                    ) : null}
                  </div>
                </div>

                <div className="flex shrink-0 items-center justify-between gap-5 border-t border-white/10 pt-4 sm:min-w-40 sm:flex-col sm:items-end sm:justify-center sm:border-0 sm:pt-0">
                  <span className="text-xl font-black text-white">
                    {formatMoney(ticket.priceCents, ticket.currency)}
                  </span>

                  {buyable ? (
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => change(row, -1)}
                        disabled={q === 0}
                        aria-label={`Remove one ${ticket.name} ticket`}
                        className="flex size-10 items-center justify-center border border-white/20 text-white transition-colors hover:border-brand hover:text-brand disabled:cursor-not-allowed disabled:opacity-30"
                      >
                        <Minus className="size-4" aria-hidden="true" />
                      </button>

                      <span
                        className="w-7 text-center text-base font-bold text-white tabular-nums"
                        aria-live="polite"
                      >
                        {q}
                      </span>

                      <button
                        type="button"
                        onClick={() => change(row, 1)}
                        disabled={q >= row.max}
                        aria-label={`Add one ${ticket.name} ticket`}
                        className="flex size-10 items-center justify-center border border-white/20 text-white transition-colors hover:border-brand hover:text-brand disabled:cursor-not-allowed disabled:opacity-30"
                      >
                        <Plus className="size-4" aria-hidden="true" />
                      </button>
                    </div>
                  ) : soldOut ? (
                    <Badge tone="brand">Sold out</Badge>
                  ) : tooFewForGroup ? (
                    <span className="text-xs text-muted">
                      Not enough left for a group
                    </span>
                  ) : row.state === "upcoming" && ticket.startsAt ? (
                    <span className="text-xs text-muted">
                      On sale from {formatDateTime(ticket.startsAt)}
                    </span>
                  ) : row.state === "ended" ? (
                    <span className="text-xs text-muted">Sale ended</span>
                  ) : (
                    <span className="text-xs text-muted">Not on sale</span>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      {over ? (
        <div className="mt-6">
          <Alert variant="info">
            This event has ended, so tickets are no longer on sale.
          </Alert>
        </div>
      ) : soldOutEvent ? (
        <div className="mt-6">
          <WaitlistPanel eventId={event.id} eventSlug={event.slug} />
        </div>
      ) : (
        <Card className="mt-6 border border-white/20 bg-black p-5 sm:p-6">
          <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-[11px] font-extrabold tracking-[0.18em] text-brand uppercase">
                Your order
              </p>
              <h3 className="mt-1 text-xl font-black text-white">
                Order summary
              </h3>
            </div>

            {ticketCount > 0 ? (
              <span className="border border-brand/50 px-3 py-1.5 text-xs font-bold text-brand">
                {ticketCount} {ticketCount === 1 ? "ticket" : "tickets"}
              </span>
            ) : null}
          </div>

          {ticketCount > 0 ? (
            <div className="mb-5 space-y-3 border-b border-white/15 pb-5">
              {selected.map((row) => (
                <div
                  key={row.ticket.id}
                  className="flex items-center justify-between gap-4 text-sm"
                >
                  <span className="text-white">
                    {row.ticket.name} × {qty(row)}
                  </span>
                  <span className="shrink-0 font-semibold text-white tabular-nums">
                    {formatMoney(
                      row.ticket.priceCents * qty(row),
                      row.ticket.currency,
                    )}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="mb-5 border-b border-white/15 pb-5 text-sm text-muted">
              Choose how many tickets you would like.
            </p>
          )}

          {ticketCount > 0 ? (
            <div className="mb-5 space-y-2">
              <div className="flex items-center justify-between gap-4 text-sm">
                <span className="text-muted">Subtotal</span>
                <span className="font-semibold text-white tabular-nums">
                  {formatMoney(totalCents, currency)}
                </span>
              </div>

              {discountCents > 0 ? (
                <div className="flex items-center justify-between gap-4 text-sm">
                  <span className="text-brand">Promo discount</span>
                  <span className="font-semibold text-brand tabular-nums">
                    −{formatMoney(discountCents, currency)}
                  </span>
                </div>
              ) : null}

              <div className="flex items-end justify-between gap-4 border-t border-white/15 pt-4">
                <span className="text-sm font-bold text-white">
                  Total payable
                </span>
                <span className="text-2xl font-black text-white tabular-nums">
                  {formatMoney(payableCents, currency)}
                </span>
              </div>
            </div>
          ) : null}

          {ticketCount > 0 && user && !outOfRange && totalCents > 0 ? (
            <div className="mb-5">
              <PromoCodeInput
                eventId={event.id}
                items={selected.map((row) => ({
                  ticketTypeId: row.ticket.id,
                  quantity: qty(row),
                }))}
                applied={promo}
                onApplied={setPromo}
                onCleared={() => setPromo(null)}
              />
              {promo ? (
                <p className="mt-2 text-xs text-muted">
                  {formatMoney(totalCents, currency)} less{" "}
                  {formatMoney(discountCents, currency)} promo discount.
                </p>
              ) : null}
            </div>
          ) : null}

          {error ? (
            <div className="mb-4">
              <Alert>{error}</Alert>
            </div>
          ) : null}

          {outOfRange ? (
            <div className="mb-4">
              <Alert variant="info">
                Availability changed. Adjust your tickets to continue.
              </Alert>
            </div>
          ) : null}

          <Button
            size="lg"
            className="w-full"
            loading={createOrder.isPending}
            disabled={ticketCount === 0 || outOfRange}
            onClick={submit}
          >
            {buttonLabel}
          </Button>

          {user ? (
            <p className="mt-3 text-center text-xs text-muted">
              Your tickets are held for 15 minutes while you pay.
            </p>
          ) : (
            <p className="mt-3 text-center text-xs text-muted">
              Sign in or create an account to complete your booking.
            </p>
          )}
        </Card>
      )}
    </div>
  );
}

/*
 * END OF FILE: frontend/src/components/TicketPicker.tsx
 */