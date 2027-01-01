
/*
 * PROJECT: Ticket Take It
 * PATH: frontend/src/pages/seller/EventSales.tsx
 * STATUS: Seller sales intelligence redesign
 * PURPOSE: Present event sales performance and financial indicators.
 * DETAILED EXPLANATION:
 * Preserves /events/:id/analytics, chart controls, forecasts,
 * ticket-type breakdowns, promo-code performance and refund reporting.
 * Keeps existing analytics response contracts and currency calculations.
 */

import { useState } from "react";
import type { ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  BarChart3,
  Banknote,
  CalendarDays,
  CircleDollarSign,
  ScanLine,
  Ticket,
  Users,
} from "lucide-react";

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

function Stat({
  icon: Icon,
  label,
  value,
  hint,
}: {
  icon: typeof Ticket;
  label: string;
  value: ReactNode;
  hint?: string;
}) {
  return (
    <Card className="border border-white/10 bg-black p-5">
      <div className="flex items-center gap-2 text-xs font-semibold text-white/40">
        <Icon className="size-4 text-[#FF5A1F]" aria-hidden="true" />
        {label}
      </div>

      <div className="mt-3 text-2xl font-black text-white tabular-nums">
        {value}
      </div>

      {hint ? (
        <p className="mt-2 text-xs leading-5 text-white/40">{hint}</p>
      ) : null}
    </Card>
  );
}

function Bar({ percent }: { percent: number }) {
  return (
    <div
      className="h-2 w-full overflow-hidden rounded-full bg-white/10"
      aria-hidden="true"
    >
      <div
        className="h-full rounded-full bg-[#FF5A1F]"
        style={{
          width: `${Math.min(100, Math.max(0, percent))}%`,
        }}
      />
    </div>
  );
}

const metricButton = (active: boolean) =>
  cx(
    "rounded-md px-3 py-2 text-xs font-bold transition-colors",
    active
      ? "bg-[#FF5A1F] text-black"
      : "text-white/45 hover:bg-white/5 hover:text-white",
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
        <Button
          variant="secondary"
          onClick={() => void query.refetch()}
        >
          Try again
        </Button>
      </div>
    );
  }

  const {
    summary: s,
    byDay,
    byTicketType,
    promos,
    currency,
    otherCurrencies,
  } = query.data;

  const money = (cents: number) => formatMoney(cents, currency);

  return (
    <div className="space-y-8">
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#FF5A1F]">
            EVENT INTELLIGENCE
          </p>
          <h3 className="mt-1 text-2xl font-black text-white">
            Sales performance
          </h3>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-white/45">
            Track ticket sales, revenue, attendance and sales-channel
            performance for this event.
          </p>
        </div>

        <span className="flex items-center gap-2 text-xs text-white/40">
          <CalendarDays className="size-4 text-[#FF5A1F]" />
          Refreshes every minute
        </span>
      </section>

      {otherCurrencies.length > 0 ? (
        <Alert variant="info">
          Some tickets are priced in {otherCurrencies.join(", ")}. Revenue
          here only adds up {currency}.
        </Alert>
      ) : null}

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat
          icon={Ticket}
          label="Tickets sold"
          value={s.ticketsSold.toLocaleString()}
          hint={`${s.sellThroughPercent}% of ${s.capacity.toLocaleString()} capacity, including ${s.compsIssued.toLocaleString()} free tickets`}
        />

        <Stat
          icon={Banknote}
          label="Recorded revenue"
          value={money(s.revenueCents)}
          hint={
            s.orders > 0
              ? `Average order ${money(s.averageOrderCents)}`
              : "No paid orders yet"
          }
        />

        <Stat
          icon={Users}
          label="Paid orders"
          value={s.orders.toLocaleString()}
          hint={
            s.waiting > 0
              ? `${s.waiting.toLocaleString()} on the waitlist`
              : "Confirmed orders"
          }
        />

        <Stat
          icon={ScanLine}
          label="Checked in"
          value={s.checkedIn.toLocaleString()}
          hint={
            s.rating
              ? `Rated ${s.rating.average?.toFixed(1)} from ${s.rating.count} ${
                  s.rating.count === 1 ? "review" : "reviews"
                }`
              : "Attendee check-in activity"
          }
        />
      </section>

      <section className="space-y-3">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#FF5A1F]">
            SALES PROJECTION
          </p>
          <h3 className="mt-1 text-lg font-black text-white">
            Event forecast
          </h3>
        </div>

        <SalesForecast data={query.data} startsAt={event.startsAt} />
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#FF5A1F]">
              SALES HISTORY
            </p>
            <h3 className="mt-1 text-lg font-black text-white">
              Daily performance
            </h3>
          </div>

          <div
            className="flex gap-1 rounded-lg border border-white/10 bg-black p-1"
            role="group"
            aria-label="Chart shows"
          >
            <button
              type="button"
              className={metricButton(metric === "tickets")}
              aria-pressed={metric === "tickets"}
              onClick={() => setMetric("tickets")}
            >
              Tickets
            </button>

            <button
              type="button"
              className={metricButton(metric === "revenue")}
              aria-pressed={metric === "revenue"}
              onClick={() => setMetric("revenue")}
            >
              Revenue
            </button>
          </div>
        </div>

        <Card className="border border-white/10 bg-black p-4 sm:p-6">
          {byDay.length === 0 ? (
            <EmptyState
              icon={<BarChart3 className="size-6" aria-hidden="true" />}
              title="No sales yet"
              text="Sales per day appear here after the first paid order."
            />
          ) : (
            <>
              <SalesChart
                days={byDay}
                metric={metric}
                currency={currency}
              />

              <details className="mt-5 border-t border-white/10 pt-4 text-sm">
                <summary className="cursor-pointer text-xs font-bold text-white/50 transition-colors hover:text-[#FF5A1F]">
                  VIEW DAILY SALES TABLE
                </summary>

                <div className="mt-4 max-h-72 overflow-auto">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="border-b border-white/10 text-[10px] font-bold uppercase tracking-wider text-white/35">
                        <th className="py-3">Day</th>
                        <th className="py-3 text-right">Tickets</th>
                        <th className="py-3 text-right">Orders</th>
                        <th className="py-3 text-right">Revenue</th>
                      </tr>
                    </thead>

                    <tbody>
                      {[...byDay].reverse().map((day) => (
                        <tr
                          key={day.day}
                          className="border-b border-white/5 last:border-0"
                        >
                          <td className="py-3 text-xs text-white/75">
                            {shortDay(day.day)}
                          </td>

                          <td className="py-3 text-right text-xs tabular-nums text-white/50">
                            {day.tickets.toLocaleString()}
                          </td>

                          <td className="py-3 text-right text-xs tabular-nums text-white/50">
                            {day.orders.toLocaleString()}
                          </td>

                          <td className="py-3 text-right text-xs font-semibold tabular-nums text-white">
                            {money(day.revenueCents)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </details>
            </>
          )}
        </Card>
      </section>

      <section className="space-y-4">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#FF5A1F]">
            PRODUCT PERFORMANCE
          </p>
          <h3 className="mt-1 text-lg font-black text-white">
            Sales by ticket type
          </h3>
        </div>

        <Card className="overflow-x-auto border border-white/10 bg-black">
          <table className="w-full min-w-120 text-left text-sm">
            <thead>
              <tr className="border-b border-white/10 text-[10px] font-bold uppercase tracking-wider text-white/35">
                <th className="px-5 py-4">Ticket product</th>
                <th className="px-5 py-4">Allocation progress</th>
                <th className="px-5 py-4 text-right">Revenue</th>
              </tr>
            </thead>

            <tbody>
              {byTicketType.map((ticket) => {
                const percent =
                  ticket.quantity > 0
                    ? (ticket.tickets / ticket.quantity) * 100
                    : 0;

                return (
                  <tr
                    key={ticket.id}
                    className="border-b border-white/5 last:border-0"
                  >
                    <td className="px-5 py-4">
                      <span className="block font-bold text-white">
                        {ticket.name}
                      </span>
                      <span className="mt-1 block text-xs text-white/40">
                        {formatMoney(ticket.priceCents, ticket.currency)} each
                      </span>
                    </td>

                    <td className="w-2/5 px-5 py-4">
                      <span className="mb-2 block text-xs tabular-nums text-white/70">
                        {ticket.tickets.toLocaleString()} of{" "}
                        {ticket.quantity.toLocaleString()}
                      </span>
                      <Bar percent={percent} />
                    </td>

                    <td className="px-5 py-4 text-right font-bold tabular-nums text-white">
                      {formatMoney(ticket.revenueCents, ticket.currency)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      </section>

      {promos.length > 0 || s.refundedCents > 0 ? (
        <section className="grid gap-4 lg:grid-cols-2">
          {promos.length > 0 ? (
            <Card className="border border-white/10 bg-black p-5 sm:p-6">
              <div className="flex items-center gap-2">
                <CircleDollarSign
                  className="size-5 text-[#FF5A1F]"
                  aria-hidden="true"
                />
                <h3 className="text-sm font-black text-white">
                  Promotional performance
                </h3>
              </div>

              <p className="mt-2 text-xs text-white/40">
                {money(s.discountCents)} given away in discounts.
              </p>

              <ul className="mt-4 divide-y divide-white/10">
                {promos.map((promo) => (
                  <li
                    key={promo.code}
                    className="flex flex-wrap items-center justify-between gap-3 py-3"
                  >
                    <span className="font-mono text-sm font-bold text-[#FF5A1F]">
                      {promo.code}
                    </span>

                    <span className="text-xs text-white/50">
                      {promo.orders.toLocaleString()}{" "}
                      {promo.orders === 1 ? "order" : "orders"} ·{" "}
                      {money(promo.discountCents)}
                    </span>
                  </li>
                ))}
              </ul>
            </Card>
          ) : null}

          {s.refundedCents > 0 ? (
            <Card className="border border-white/10 bg-black p-5 sm:p-6">
              <div className="flex items-center gap-2">
                <Banknote
                  className="size-5 text-[#FF5A1F]"
                  aria-hidden="true"
                />
                <h3 className="text-sm font-black text-white">
                  Refund activity
                </h3>
              </div>

              <p className="mt-4 text-3xl font-black text-white tabular-nums">
                {money(s.refundedCents)}
              </p>

              <p className="mt-2 text-xs leading-5 text-white/45">
                {s.refundedTickets.toLocaleString()}{" "}
                {s.refundedTickets === 1 ? "ticket" : "tickets"} refunded.
                This amount is not included in the revenue above.
              </p>
            </Card>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}

/*
 * END OF FILE: frontend/src/pages/seller/EventSales.tsx
 */
