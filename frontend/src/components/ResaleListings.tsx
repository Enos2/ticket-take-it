
/*
 * PROJECT: Ticket Take It
 * PATH: frontend/src/components/ResaleListings.tsx
 * STATUS: PURE-CONTRAST REDESIGN
 * PURPOSE: Displays resale tickets available for an event.
 * DETAILED EXPLANATION:
 * Preserves resale listing retrieval, periodic refresh, authentication,
 * purchase mutation, error handling, cache invalidation and checkout routing.
 * Applies the approved black, white and electric-orange design.
 */

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocation, useNavigate } from "react-router-dom";
import { ArrowRight, Repeat2, Ticket } from "lucide-react";
import { api, errorMessage } from "../lib/api";
import { useAuth } from "../lib/authStore";
import { TIER_LABEL } from "../lib/events";
import { formatMoney } from "../lib/format";
import { seatLabel } from "../lib/seating";
import type { BoughtListing, EventResale } from "../lib/resale";
import type { EventSummary } from "../lib/types";
import Alert from "./ui/Alert";
import Badge from "./ui/Badge";
import Button from "./ui/Button";
import Card from "./ui/Card";

export default function ResaleListings({ event }: { event: EventSummary }) {
  const user = useAuth((s) => s.user);
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();

  const [error, setError] = useState<string | null>(null);

  const query = useQuery({
    queryKey: ["resale", event.id],
    queryFn: () => api.get<EventResale>(`/resale/events/${event.id}`),
    refetchInterval: 60_000,
  });

  const buy = useMutation({
    mutationFn: (listingId: string) => api.post<BoughtListing>(`/resale/listings/${listingId}/buy`),
    onSuccess: (order) => {
      void queryClient.invalidateQueries({ queryKey: ["resale", event.id] });
      void queryClient.invalidateQueries({ queryKey: ["my-orders"] });
      navigate(`/checkout/${order.id}`);
    },
    onError: (err) => {
      setError(errorMessage(err));
      void queryClient.invalidateQueries({ queryKey: ["resale", event.id] });
    },
  });

  function handleBuy(listingId: string) {
    setError(null);

    if (!user) {
      navigate("/login", { state: { from: location.pathname } });
      return;
    }

    buy.mutate(listingId);
  }

  if (!query.data || !query.data.enabled || query.data.listings.length === 0) return null;

  const { listings } = query.data;

  return (
    <section className="mt-12 border-t border-white/10 pt-9" aria-label="Resale tickets">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-[#FF5A1F]">
            <Repeat2 className="size-4" />
            <p className="text-xs font-bold uppercase tracking-[0.2em]">Fan-to-fan resale</p>
          </div>

          <h2 className="mt-2 text-2xl font-black tracking-tight text-white">
            Resale tickets
          </h2>

          <p className="mt-2 max-w-2xl text-sm leading-6 text-white/55">
            Tickets from fans who can no longer attend. Organiser price limits apply, and a new QR code is issued when your purchase is complete.
          </p>
        </div>

        <span className="rounded-full border border-white/10 px-3 py-1.5 text-xs text-white/55">
          {listings.length} {listings.length === 1 ? "listing" : "listings"}
        </span>
      </div>

      {error ? (
        <div className="mb-4">
          <Alert>{error}</Alert>
        </div>
      ) : null}

      <ul className="grid gap-3">
        {listings.map((listing) => (
          <li key={listing.id}>
            <Card className="border-white/10 bg-[#0A0A0A] p-4 shadow-none transition-colors hover:border-white/25 sm:p-5">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-start gap-3">
                  <div className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-[#FF5A1F]/25 bg-[#FF5A1F]/10">
                    <Ticket className="size-5 text-[#FF5A1F]" />
                  </div>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-bold text-white">{listing.ticketType.name}</h3>
                      <Badge tone={listing.ticketType.tier === "VIP" ? "brand" : "neutral"}>
                        {TIER_LABEL[listing.ticketType.tier]}
                      </Badge>
                    </div>

                    {listing.seat ? (
                      <p className="mt-1 text-sm text-white/65">{seatLabel(listing.seat)}</p>
                    ) : null}

                    <p className="mt-2 text-xs text-white/40">
                      Original price: {formatMoney(listing.faceValueCents, listing.currency)}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center justify-between gap-4 border-t border-white/10 pt-3 sm:flex-col sm:items-end sm:border-0 sm:pt-0">
                  <div className="sm:text-right">
                    <p className="text-xs text-white/40">Resale price</p>
                    <p className="mt-1 text-xl font-black tracking-tight text-white">
                      {formatMoney(listing.priceCents, listing.currency)}
                    </p>
                  </div>

                  <Button
                    size="sm"
                    loading={buy.isPending && buy.variables === listing.id}
                    onClick={() => handleBuy(listing.id)}
                  >
                    {user ? "Buy ticket" : "Sign in to buy"}
                    <ArrowRight className="ml-2 size-4" />
                  </Button>
                </div>
              </div>
            </Card>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* END OF FILE: frontend/src/components/ResaleListings.tsx */
