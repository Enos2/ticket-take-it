// ==========================================
// FILE: frontend/src/pages/seller/EventSales.tsx
// PURPOSE: How an event is selling: totals, a forecast, tickets and revenue per day, each ticket type, and promo code use.
// ==========================================
import { useState } from "react";
import type { ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { BarChart3, Banknote, ScanLine, Ticket, Users } from "lucide-react";
import SalesChart from "../../components/seller/SalesChart";
import SalesForecast from "../../components/seller/SalesForecast";
import type { Metric } from "../../components/seller/SalesChart";
import Alert from "../../components/ui/Alert";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import EmptyState from "../../components/ui/EmptyState";
import { PageSpinner } from "../../components/ui/Spinner";
import { api, errorMessage } from "../../lib/api";
import { cx } from "../../lib/cx";
import { formatMoney } from "../../lib/format";
import { shortDay } from "../../lib/analytics";
import type { EventSales as EventSalesData } from "../../lib/analytics";
import { useManagedEvent } from "../../lib/useManagedEvent";
import { useTitle } from "../../lib/useTitle";

function Stat({ icon: Icon, label, value, hint }: { icon: typeof Ticket; label: string; value: ReactNode; hint?: string }) {
  return (
    <Card className="p-5">
      <div className="flex items-center gap-2 text-sm text-muted">
        <Icon className="size-4 text-gold" aria-hidden="true" />
        {label}
      </div>
      <div className="mt-2 text-2xl font-extrabold text-fg tabular-nums">{value}</div>
      {hint ? <p className="mt-1 text-xs text-muted">{hint}</p> : null}
    </Card>
  );
}

function Bar({ percent }: { percent: number }) {
  return (
    <span className="block h-1.5 w-full overflow-hidden rounded-full bg-line" aria-hidden="true">
      <span className="block h-full rounded-full bg-gold" style={{ width: `${Math.min(100, Math.max(0, percent))}%` }} />
    </span>
  );
}

const metricButton = (active: boolean) =>
  cx(
    "rounded-md px-3 py-1.5 text-sm font-semibold transition-colors",
    active ? "bg-gold text-ink" : "text-muted hover:text-fg"
  );

export default function EventSales() {
  const { event } = useManagedEvent();
  useTitle(`${event.title} · Sales`);

  const [metric, setMetric] = useState<Metric>("tickets");

  const query = useQuery({
    queryKey: ["event-sales", event.id],
    queryFn: () => api.get<EventSalesData>(`/events/${event.id}/analytics`),
    refetchInterval: 60_000,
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

  const { summary: s, byDay, byTicketType, promos, currency, otherCurrencies } = query.data;
  const money = (cents: number) => formatMoney(cents, currency);

  return (
    <div className="space-y-8">
      <div>
        <h3 className="text-lg font-bold text-fg">Sales</h3>
        <p className="text-sm text-muted">Paid orders only. Free tickets you gave out, unpaid orders and refunded orders are not counted as sales.</p>
      </div>

      {otherCurrencies.length > 0 ? (
        <Alert variant="info">Some tickets are priced in {otherCurrencies.join(", ")}. Revenue here only adds up {currency}.</Alert>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat
          icon={Ticket}
          label="Tickets sold"
          value={s.ticketsSold}
          hint={`${s.sellThroughPercent}% of ${s.capacity} (including ${s.compsIssued} free)`}
        />
        <Stat icon={Banknote} label="Revenue" value={money(s.revenueCents)} hint={s.orders > 0 ? `Average order ${money(s.averageOrderCents)}` : undefined} />
        <Stat icon={Users} label="Orders" value={s.orders} hint={s.waiting > 0 ? `${s.waiting} on the waitlist` : undefined} />
        <Stat
          icon={ScanLine}
          label="Checked in"
          value={s.checkedIn}
          hint={s.rating ? `Rated ${s.rating.average?.toFixed(1)} from ${s.rating.count} ${s.rating.count === 1 ? "review" : "reviews"}` : undefined}
        />
      </div>

      <SalesForecast data={query.data} startsAt={event.startsAt} />

      <Card className="p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-semibold tracking-widest text-gold uppercase">Per day</h3>
          <div className="flex gap-1 rounded-lg border border-line p-1" role="group" aria-label="Chart shows">
            <button type="button" className={metricButton(metric === "tickets")} aria-pressed={metric === "tickets"} onClick={() => setMetric("tickets")}>
              Tickets
            </button>
            <button type="button" className={metricButton(metric === "revenue")} aria-pressed={metric === "revenue"} onClick={() => setMetric("revenue")}>
              Revenue
            </button>
          </div>
        </div>

        {byDay.length === 0 ? (
          <EmptyState icon={<BarChart3 className="size-6" aria-hidden="true" />} title="No sales yet" text="Sales per day appear here after the first paid order." />
        ) : (
          <>
            <SalesChart days={byDay} metric={metric} currency={currency} />
            <details className="mt-4 text-sm">
              <summary className="cursor-pointer text-muted hover:text-fg">Show as a table</summary>
              <div className="mt-3 max-h-72 overflow-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-b border-line text-xs tracking-wide text-muted uppercase">
                      <th className="py-2 font-semibold">Day</th>
                      <th className="py-2 text-right font-semibold">Tickets</th>
                      <th className="py-2 text-right font-semibold">Orders</th>
                      <th className="py-2 text-right font-semibold">Revenue</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...byDay].reverse().map((d) => (
                      <tr key={d.day} className="border-b border-line last:border-0">
                        <td className="py-2 text-fg">{shortDay(d.day)}</td>
                        <td className="py-2 text-right tabular-nums text-muted">{d.tickets}</td>
                        <td className="py-2 text-right tabular-nums text-muted">{d.orders}</td>
                        <td className="py-2 text-right tabular-nums text-fg">{money(d.revenueCents)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>
          </>
        )}
      </Card>

      <section>
        <h3 className="mb-3 text-sm font-semibold tracking-widest text-gold uppercase">By ticket type</h3>
        <Card className="overflow-x-auto">
          <table className="w-full min-w-120 text-left text-sm">
            <thead>
              <tr className="border-b border-line text-xs tracking-wide text-muted uppercase">
                <th className="px-5 py-3 font-semibold">Ticket</th>
                <th className="px-5 py-3 font-semibold">Sold</th>
                <th className="px-5 py-3 text-right font-semibold">Revenue</th>
              </tr>
            </thead>
            <tbody>
              {byTicketType.map((t) => (
                <tr key={t.id} className="border-b border-line last:border-0">
                  <td className="px-5 py-3">
                    <span className="block font-medium text-fg">{t.name}</span>
                    <span className="text-xs text-muted">{formatMoney(t.priceCents, t.currency)} each</span>
                  </td>
                  <td className="w-2/5 px-5 py-3">
                    <span className="mb-1.5 block text-fg tabular-nums">
                      {t.tickets} <span className="text-muted">of {t.quantity}</span>
                    </span>
                    <Bar percent={t.quantity > 0 ? (t.tickets / t.quantity) * 100 : 0} />
                  </td>
                  <td className="px-5 py-3 text-right font-medium text-fg tabular-nums">{formatMoney(t.revenueCents, t.currency)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </section>

      {promos.length > 0 || s.refundedCents > 0 ? (
        <section className="grid gap-4 lg:grid-cols-2">
          {promos.length > 0 ? (
            <Card className="p-5">
              <h3 className="text-sm font-semibold tracking-widest text-gold uppercase">Promo codes</h3>
              <p className="mt-1 text-xs text-muted">{money(s.discountCents)} given away in discounts</p>
              <ul className="mt-3 divide-y divide-line text-sm">
                {promos.map((p) => (
                  <li key={p.code} className="flex items-center justify-between py-2">
                    <span className="font-mono font-semibold text-fg">{p.code}</span>
                    <span className="text-muted">
                      {p.orders} {p.orders === 1 ? "order" : "orders"} · {money(p.discountCents)}
                    </span>
                  </li>
                ))}
              </ul>
            </Card>
          ) : null}

          {s.refundedCents > 0 ? (
            <Card className="p-5">
              <h3 className="text-sm font-semibold tracking-widest text-gold uppercase">Refunds</h3>
              <p className="mt-3 text-2xl font-extrabold text-fg tabular-nums">{money(s.refundedCents)}</p>
              <p className="mt-1 text-xs text-muted">
                {s.refundedTickets} {s.refundedTickets === 1 ? "ticket" : "tickets"} refunded. This is not included in the revenue above.
              </p>
            </Card>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}
// ==========================================
// END OF FILE: frontend/src/pages/seller/EventSales.tsx
// ==========================================