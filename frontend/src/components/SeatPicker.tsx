
/*
 * PROJECT: Ticket Take It
 * PATH: frontend/src/components/SeatPicker.tsx
 * STATUS: PURE-CONTRAST REDESIGN
 * PURPOSE: Allows visitors to select event seats and create an order.
 * DETAILED EXPLANATION:
 * Preserves seat availability checks, selection limits, authentication,
 * order creation, cache invalidation and checkout navigation.
 * Updates the presentation to the approved black, white and electric-orange
 * visual identity without changing the booking API.
 */

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocation, useNavigate } from "react-router-dom";
import { ArrowRight, Armchair, LockKeyhole, Ticket } from "lucide-react";
import { api, errorMessage } from "../lib/api";
import { useAuth } from "../lib/authStore";
import { isEventOver } from "../lib/events";
import { formatMoney } from "../lib/format";
import { MAX_SEATS_PER_ORDER } from "../lib/seating";
import type { MapSeat, MapSection, PublicSeatMap, PublicSeatState } from "../lib/seating";
import type { EventSummary, Order } from "../lib/types";
import SeatMap, { SeatLegend } from "./SeatMap";
import Alert from "./ui/Alert";
import Button from "./ui/Button";
import Card from "./ui/Card";

interface SeatPickerProps {
  event: EventSummary;
  map: PublicSeatMap;
}

export default function SeatPicker({ event, map }: SeatPickerProps) {
  const user = useAuth((s) => s.user);
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();

  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);

  const over = isEventOver(event);

  const seatById = new Map<string, { seat: MapSeat<PublicSeatState>; section: MapSection<PublicSeatState> }>();

  for (const section of map.sections) {
    for (const row of section.rows) {
      for (const seat of row.seats) {
        seatById.set(seat.id, { seat, section });
      }
    }
  }

  const chosen = [...selected]
    .map((id) => seatById.get(id))
    .filter((entry): entry is NonNullable<typeof entry> => entry !== undefined && entry.seat.state === "available");

  const anyFree = [...seatById.values()].some((entry) => entry.seat.state === "available");
  const totalCents = chosen.reduce((sum, entry) => sum + entry.section.ticketType.priceCents, 0);
  const currency = chosen[0]?.section.ticketType.currency ?? map.sections[0]?.ticketType.currency ?? "KES";

  const createOrder = useMutation({
    mutationFn: (seatIds: string[]) => api.post<Order>("/orders", { items: [], seatIds }),
    onSuccess: (order) => {
      void queryClient.invalidateQueries({ queryKey: ["seat-map", event.id] });
      void queryClient.invalidateQueries({ queryKey: ["event", event.slug] });
      void queryClient.invalidateQueries({ queryKey: ["events"] });
      void queryClient.invalidateQueries({ queryKey: ["my-orders"] });
      navigate(order.status === "PAID" ? `/account/orders/${order.id}?paid=1` : `/checkout/${order.id}`);
    },
    onError: (err) => {
      setError(errorMessage(err));
      void queryClient.invalidateQueries({ queryKey: ["seat-map", event.id] });
    },
  });

  function toggle(seat: MapSeat<PublicSeatState>) {
    setError(null);

    setSelected((prev) => {
      const next = new Set(prev);

      if (next.has(seat.id)) {
        next.delete(seat.id);
      } else if (next.size >= MAX_SEATS_PER_ORDER) {
        setError(`You can pick up to ${MAX_SEATS_PER_ORDER} seats at a time.`);
        return prev;
      } else {
        next.add(seat.id);
      }

      return next;
    });
  }

  function submit() {
    setError(null);

    if (!user) {
      navigate("/login", { state: { from: location.pathname } });
      return;
    }

    createOrder.mutate(chosen.map((entry) => entry.seat.id));
  }

  const buttonLabel = !user
    ? "Sign in to continue"
    : totalCents === 0
      ? "Get your free seats"
      : "Continue to checkout";

  return (
    <section aria-label="Choose event seats" className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-[#FF5A1F]">
            Your place at the event
          </p>
          <h3 className="text-2xl font-black tracking-tight text-white">Choose your seats</h3>
          <p className="mt-2 max-w-xl text-sm leading-6 text-white/60">
            Select your preferred seats on the map. Available seats are selectable and your selection is shown below.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-full border border-white/15 px-3 py-2 text-xs text-white/65">
          <LockKeyhole className="size-3.5 text-[#FF5A1F]" />
          15-minute payment hold
        </div>
      </div>

      <Card className="overflow-hidden border-white/10 bg-black p-4 shadow-none sm:p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <Armchair className="size-4 text-[#FF5A1F]" />
            Seating plan
          </div>
          <span className="text-xs text-white/40">Event: {event.title}</span>
        </div>

        <SeatLegend states={["available", "selected", "held", "taken"]} />

        <div className="mt-7">
          <SeatMap
            sections={map.sections}
            selected={selected}
            isSelectable={(state) => state === "available" && !over}
            onToggle={(seat) => toggle(seat)}
          />
        </div>
      </Card>

      {over ? (
        <Alert variant="info">This event has ended, so seats are no longer on sale.</Alert>
      ) : !anyFree ? (
        <Alert variant="info">
          <p className="font-semibold">Every seat is taken right now.</p>
          <p className="mt-1">Unpaid seats may be released. Check back later for availability.</p>
        </Alert>
      ) : (
        <Card className="border-white/10 bg-[#0A0A0A] p-5 shadow-none sm:p-6">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#FF5A1F]">Your selection</p>
              <h4 className="mt-1 text-lg font-bold text-white">
                {chosen.length === 0 ? "No seats selected" : `${chosen.length} ${chosen.length === 1 ? "seat" : "seats"} selected`}
              </h4>
            </div>
            <div className="flex size-10 items-center justify-center rounded-xl border border-white/10 bg-white/5">
              <Ticket className="size-5 text-[#FF5A1F]" />
            </div>
          </div>

          {chosen.length > 0 ? (
            <ul className="mb-5 divide-y divide-white/10 border-y border-white/10" aria-live="polite">
              {chosen.map(({ seat, section }) => {
                const row = section.rows.find((r) => r.seats.some((s) => s.id === seat.id));

                return (
                  <li key={seat.id} className="flex items-center justify-between gap-4 py-3 text-sm">
                    <span className="min-w-0 text-white">
                      <span className="block font-semibold">{section.name}</span>
                      <span className="mt-0.5 block text-xs text-white/45">
                        Row {row?.row} · Seat {seat.number}
                      </span>
                    </span>
                    <span className="shrink-0 font-semibold text-white/80">
                      {formatMoney(section.ticketType.priceCents, section.ticketType.currency)}
                    </span>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="mb-5 rounded-xl border border-dashed border-white/15 px-4 py-5 text-center text-sm text-white/45">
              Choose seats from the map above to see your order summary.
            </p>
          )}

          {chosen.length > 0 ? (
            <div className="mb-5 flex items-end justify-between gap-4">
              <div>
                <p className="text-xs text-white/45">Total for selected seats</p>
                <p className="mt-1 text-2xl font-black tracking-tight text-white">
                  {formatMoney(totalCents, currency)}
                </p>
              </div>
              <span className="rounded-full bg-[#FF5A1F]/10 px-3 py-1.5 text-xs font-bold text-[#FF5A1F]">
                {chosen.length} selected
              </span>
            </div>
          ) : null}

          {error ? (
            <div className="mb-4">
              <Alert>{error}</Alert>
            </div>
          ) : null}

          <Button
            size="lg"
            className="w-full"
            loading={createOrder.isPending}
            disabled={chosen.length === 0}
            onClick={submit}
          >
            {buttonLabel}
            <ArrowRight className="ml-2 size-4" />
          </Button>

          <p className="mt-3 text-center text-xs text-white/35">
            Your seats are held for 15 minutes while you complete payment.
          </p>
        </Card>
      )}
    </section>
  );
}

/* END OF FILE: frontend/src/components/SeatPicker.tsx */
