// ==========================================
// FILE: frontend/src/pages/user/MyResale.tsx
// PURPOSE: Tickets the signed-in person put up for resale: earnings, then what is for sale, what sold and what was cancelled, each in its own panel.
// ==========================================
import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Store } from "lucide-react";
import Alert from "../../components/ui/Alert";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import EmptyState from "../../components/ui/EmptyState";
import { PageSpinner } from "../../components/ui/Spinner";
import { api, errorMessage } from "../../lib/api";
import { formatDateTime, formatMoney } from "../../lib/format";
import { useTitle } from "../../lib/useTitle";
import { LISTING_STATUS_LABEL } from "../../lib/resale";
import type { MyListing, MyResale, ResaleListingStatus } from "../../lib/resale";

const TONE: Record<ResaleListingStatus, "neutral" | "gold" | "brand" | "ok"> = {
  ACTIVE: "gold",
  RESERVED: "gold",
  SOLD: "ok",
  CANCELLED: "neutral",
};

const SECTIONS: { title: string; statuses: ResaleListingStatus[]; accent: string }[] = [
  { title: "For sale now", statuses: ["ACTIVE", "RESERVED"], accent: "border-t-gold" },
  { title: "Sold", statuses: ["SOLD"], accent: "border-t-ok" },
  { title: "Cancelled", statuses: ["CANCELLED"], accent: "border-t-muted" },
];

// Money from sold listings, added up for each currency on its own.
function Earnings({ listings }: { listings: MyListing[] }) {
  const paid = new Map<string, number>();
  const coming = new Map<string, number>();
  for (const l of listings) {
    if (l.status !== "SOLD" || l.netCents === null) continue;
    const bucket = l.payoutStatus === "PAID" ? paid : coming;
    bucket.set(l.currency, (bucket.get(l.currency) ?? 0) + l.netCents);
  }
  const forSale = listings.filter((l) => l.status === "ACTIVE" || l.status === "RESERVED").length;
  const money = (totals: Map<string, number>) =>
    totals.size === 0 ? "0" : [...totals].map(([currency, cents]) => formatMoney(cents, currency)).join(", ");

  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {[
        { label: "Paid to you", value: money(paid) },
        { label: "Still coming", value: money(coming) },
        { label: "For sale now", value: String(forSale) },
      ].map((s) => (
        <Card key={s.label} className="p-4">
          <p className="text-xs tracking-wide text-muted uppercase">{s.label}</p>
          <p className="mt-1 text-xl font-extrabold text-fg tabular-nums">{s.value}</p>
        </Card>
      ))}
    </div>
  );
}

function Row({ listing, onCancel, cancelling }: { listing: MyListing; onCancel: (id: string) => void; cancelling: boolean }) {
  return (
    <Card className="p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-semibold text-fg">
            <Link to={`/events/${listing.ticket.event.slug}`} className="hover:text-gold">
              {listing.ticket.event.title}
            </Link>
          </h3>
          <p className="text-sm font-medium text-gold">{listing.ticket.ticketType.name}</p>
        </div>
        <Badge tone={TONE[listing.status]}>{LISTING_STATUS_LABEL[listing.status]}</Badge>
      </div>

      <p className="mt-3 text-sm text-muted">
        Asking price <span className="font-semibold text-fg">{formatMoney(listing.priceCents, listing.currency)}</span>
      </p>

      {listing.status === "SOLD" && listing.netCents !== null ? (
        <div className="mt-3 space-y-1 border-t border-line pt-3 text-sm">
          <p className="text-muted">
            Sold {listing.soldAt ? formatDateTime(listing.soldAt) : ""} · commission {formatMoney(listing.feeCents ?? 0, listing.currency)}
          </p>
          <p className="text-fg">
            You receive <span className="font-bold">{formatMoney(listing.netCents, listing.currency)}</span>
          </p>
          <p className="text-xs text-muted">
            {listing.payoutStatus === "PAID"
              ? `Sent to ${listing.payoutPhone}.`
              : `We will send it to ${listing.payoutPhone}, usually within a few days.`}
          </p>
        </div>
      ) : null}

      {listing.status === "ACTIVE" ? (
        <div className="mt-3">
          <Button size="sm" variant="ghost" loading={cancelling} onClick={() => onCancel(listing.id)}>
            Cancel listing
          </Button>
        </div>
      ) : null}
    </Card>
  );
}

export default function MyResale() {
  useTitle("My resale");

  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);

  const query = useQuery({
    queryKey: ["resale-mine"],
    queryFn: () => api.get<MyResale>("/resale/mine"),
  });

  const cancel = useMutation({
    mutationFn: (listingId: string) => api.delete(`/resale/listings/${listingId}`),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["resale-mine"] });
      void queryClient.invalidateQueries({ queryKey: ["my-tickets"] });
      setError(null);
    },
    onError: (err) => {
      void queryClient.invalidateQueries({ queryKey: ["resale-mine"] });
      setError(errorMessage(err));
    },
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

  const { listings } = query.data;

  if (listings.length === 0) {
    return (
      <EmptyState
        icon={<Store className="size-6" aria-hidden="true" />}
        title="You are not selling any tickets"
        text="If an organiser allows resale, you will see a Sell button under your tickets. The price is capped by the organiser, and the ticket gets a new QR code for the buyer."
        action={
          <Link to="/account/tickets" className="font-semibold text-gold underline-offset-4 hover:underline">
            Go to My tickets
          </Link>
        }
      />
    );
  }

  return (
    <div className="space-y-4">
      {error ? <Alert>{error}</Alert> : null}
      <Earnings listings={listings} />

      {/* each kind of listing gets its own panel, so they never run together */}
      {SECTIONS.map((section) => {
        const rows = listings.filter((l) => section.statuses.includes(l.status));
        if (rows.length === 0) return null;
        return (
          <section key={section.title} className={`rounded-3xl border border-line border-t-4 ${section.accent} bg-panel/40 p-4 sm:p-6`}>
            <h2 className="mb-4 flex items-center gap-3 text-lg font-bold text-fg">
              {section.title}
              <Badge>{rows.length}</Badge>
            </h2>
            <ul className="space-y-4">
              {rows.map((listing) => (
                <li key={listing.id}>
                  <Row listing={listing} onCancel={(id) => cancel.mutate(id)} cancelling={cancel.isPending && cancel.variables === listing.id} />
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
// ==========================================
// END OF FILE: frontend/src/pages/user/MyResale.tsx
// ==========================================