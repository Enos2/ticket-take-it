// ==========================================
// FILE: frontend/src/components/seller/SellerOverview.tsx
// PURPOSE: The top of the organiser's home page: this week against last week, what needs attention, and the next events.
// ==========================================
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { CalendarDays, CheckCircle2, Minus, TrendingDown, TrendingUp } from "lucide-react";
import Alert from "../ui/Alert";
import Badge from "../ui/Badge";
import Card from "../ui/Card";
import { api } from "../../lib/api";
import { cx } from "../../lib/cx";
import { formatDateTime, formatMoney } from "../../lib/format";
import { trendText } from "../../lib/sellerDashboard";
import type { Figure, SellerDashboardData } from "../../lib/sellerDashboard";

function Stat({ label, figure, display }: { label: string; figure: Figure; display: string }) {
  const { direction } = figure.trend;
  const Icon = direction === "up" ? TrendingUp : direction === "down" ? TrendingDown : Minus;
  return (
    <Card className="p-5">
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-2 text-2xl font-extrabold text-fg tabular-nums">{display}</p>
      <p className={cx("mt-1 flex items-center gap-1.5 text-xs", direction === "up" ? "text-ok" : direction === "down" ? "text-brand" : "text-muted")}>
        <Icon className="size-3.5" aria-hidden="true" />
        {trendText(figure.trend)}
      </p>
    </Card>
  );
}

function Row({ to, children }: { to: string; children: React.ReactNode }) {
  return (
    <li>
      <Link to={to} className="flex items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-sm text-fg transition-colors hover:bg-panel-2">
        {children}
      </Link>
    </li>
  );
}

export default function SellerOverview() {
  const query = useQuery({
    queryKey: ["seller-dashboard"],
    queryFn: () => api.get<SellerDashboardData>("/sellers/dashboard"),
    refetchInterval: 60_000,
  });

  // The overview is extra. If it cannot load, the list of events below still works.
  if (query.isPending) return null;
  if (query.isError) return <Alert variant="info">The weekly overview could not be loaded. Your events are below.</Alert>;

  const d = query.data;
  const a = d.attention;
  const hasAttention = a.refunds.total > 0 || a.waitlist.total > 0 || a.needsChanges.length > 0 || a.emptyDrafts.length > 0;
  const quiet = d.activeEvents === 0 && !hasAttention && d.week.tickets.value === 0 && d.week.orders.value === 0 && d.week.tickets.trend.direction === "same";
  if (quiet) return null; // a brand new organiser sees just the event list and the Create button

  return (
    <section className="mb-10 space-y-6" aria-label="Overview">
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Tickets sold, last 7 days" figure={d.week.tickets} display={String(d.week.tickets.value)} />
        <Stat label="Revenue, last 7 days" figure={d.week.revenueCents} display={formatMoney(d.week.revenueCents.value, d.currency)} />
        <Stat label="Orders, last 7 days" figure={d.week.orders} display={String(d.week.orders.value)} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="text-sm font-semibold tracking-widest text-gold uppercase">Needs your attention</h2>
          {hasAttention ? (
            <ul className="mt-3 space-y-1">
              {a.refunds.events.map((e) => (
                <Row key={`refund-${e.id}`} to={`/seller/events/${e.id}/refunds`}>
                  <span>
                    <span className="font-semibold">{e.count}</span> refund {e.count === 1 ? "request" : "requests"} waiting: {e.title}
                  </span>
                  <Badge tone="gold">Decide</Badge>
                </Row>
              ))}
              {a.waitlist.events.map((e) => (
                <Row key={`waitlist-${e.id}`} to={`/seller/events/${e.id}/waitlist`}>
                  <span>
                    <span className="font-semibold">{e.count}</span> {e.count === 1 ? "person is" : "people are"} waiting for tickets: {e.title}
                  </span>
                  <Badge>Waitlist</Badge>
                </Row>
              ))}
              {a.needsChanges.map((e) => (
                <Row key={`changes-${e.id}`} to={`/seller/events/${e.id}`}>
                  <span>{e.status === "REJECTED" ? `${e.title} was not approved` : `${e.title} was taken down`}</span>
                  <Badge tone="gold">Fix</Badge>
                </Row>
              ))}
              {a.emptyDrafts.map((e) => (
                <Row key={`draft-${e.id}`} to={`/seller/events/${e.id}/tickets`}>
                  <span>{e.title} has no tickets yet</span>
                  <Badge>Add tickets</Badge>
                </Row>
              ))}
            </ul>
          ) : (
            <p className="mt-3 flex items-center gap-2 text-sm text-muted">
              <CheckCircle2 className="size-4 text-ok" aria-hidden="true" />
              You are all caught up.
            </p>
          )}
        </Card>

        <Card className="p-5">
          <h2 className="text-sm font-semibold tracking-widest text-gold uppercase">Coming up</h2>
          {d.upcoming.length === 0 ? (
            <p className="mt-3 text-sm text-muted">No live events coming up. Publish an event and it appears here.</p>
          ) : (
            <ul className="mt-3 space-y-1">
              {d.upcoming.map((e) => {
                const percent = e.capacity > 0 ? Math.min(100, Math.round((e.taken / e.capacity) * 100)) : 0;
                return (
                  <li key={e.id}>
                    <Link to={`/seller/events/${e.id}/sales`} className="block rounded-lg px-3 py-2.5 transition-colors hover:bg-panel-2">
                      <span className="flex items-center justify-between gap-3">
                        <span className="min-w-0 truncate text-sm font-semibold text-fg">{e.title}</span>
                        {e.status === "SOLD_OUT" ? <Badge tone="ok">Sold out</Badge> : <span className="shrink-0 text-xs text-muted tabular-nums">{percent}% sold</span>}
                      </span>
                      <span className="mt-0.5 flex items-center gap-1.5 text-xs text-muted">
                        <CalendarDays className="size-3.5 text-gold" aria-hidden="true" />
                        {formatDateTime(e.startsAt)} · {e.city}
                      </span>
                      <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-line" aria-hidden="true">
                        <span className="block h-full rounded-full bg-gold" style={{ width: `${percent}%` }} />
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
          {d.activeEvents > d.upcoming.length ? <p className="mt-3 px-3 text-xs text-muted">{d.activeEvents} live events in total. The rest are in the list below.</p> : null}
        </Card>
      </div>
    </section>
  );
}
// ==========================================
// END OF FILE: frontend/src/components/seller/SellerOverview.tsx
// ==========================================