/*
 * PROJECT: Ticket Take It
 * PATH: frontend/src/components/seller/SellerOverview.tsx
 * STATUS: Seller business-performance overview redesign
 * PURPOSE: Show recent trading performance, operational attention and upcoming events.
 * DETAILED EXPLANATION:
 * Preserves the existing /sellers/dashboard endpoint and all response fields.
 * Retains week-on-week comparisons, refund and waitlist queues,
 * event-change alerts and upcoming-event sales progress.
 */

import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Minus,
  TrendingDown,
  TrendingUp,
} from "lucide-react";

import Alert from "../ui/Alert";
import Badge from "../ui/Badge";
import Card from "../ui/Card";

import { api } from "../../lib/api";
import { cx } from "../../lib/cx";
import { formatDateTime, formatMoney } from "../../lib/format";
import { trendText } from "../../lib/sellerDashboard";
import type {
  Figure,
  SellerDashboardData,
} from "../../lib/sellerDashboard";

function Stat({
  label,
  figure,
  display,
  detail,
}: {
  label: string;
  figure: Figure;
  display: string;
  detail: string;
}) {
  const direction = figure.trend.direction;

  const Icon =
    direction === "up"
      ? TrendingUp
      : direction === "down"
        ? TrendingDown
        : Minus;

  return (
    <Card className="border border-white/10 bg-black p-5">
      <p className="text-xs font-semibold text-white/45">{label}</p>

      <p className="mt-3 text-3xl font-black tabular-nums text-white">
        {display}
      </p>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <span
          className={cx(
            "inline-flex items-center gap-1.5 text-xs font-semibold",
            direction === "up"
              ? "text-[#FF5A1F]"
              : direction === "down"
                ? "text-white/60"
                : "text-white/40",
          )}
        >
          <Icon className="size-3.5" aria-hidden="true" />
          {trendText(figure.trend)}
        </span>

        <span className="text-[10px] text-white/35">{detail}</span>
      </div>
    </Card>
  );
}

function QueueRow({
  to,
  children,
  badge,
}: {
  to: string;
  children: React.ReactNode;
  badge: string;
}) {
  return (
    <li>
      <Link
        to={to}
        className="group flex items-center justify-between gap-3 rounded-lg border border-transparent px-3 py-3 transition-colors hover:border-white/10 hover:bg-white/4"
      >
        <span className="min-w-0 text-sm leading-5 text-white/75 group-hover:text-white">
          {children}
        </span>

        <span className="flex shrink-0 items-center gap-2">
          <span className="rounded-md border border-[#FF5A1F]/30 px-2 py-1 text-[10px] font-bold text-[#FF5A1F]">
            {badge}
          </span>

          <ArrowRight
            className="size-3.5 text-white/25 transition-colors group-hover:text-[#FF5A1F]"
            aria-hidden="true"
          />
        </span>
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

  if (query.isPending) return null;

  if (query.isError) {
    return (
      <Alert variant="info">
        The performance overview could not be loaded. Your event portfolio
        is still available below.
      </Alert>
    );
  }

  const d = query.data;
  const a = d.attention;

  const hasAttention =
    a.refunds.total > 0 ||
    a.waitlist.total > 0 ||
    a.needsChanges.length > 0 ||
    a.emptyDrafts.length > 0;

  const quiet =
    d.activeEvents === 0 &&
    !hasAttention &&
    d.week.tickets.value === 0 &&
    d.week.orders.value === 0 &&
    d.week.tickets.trend.direction === "same";

  if (quiet) {
    return (
      <Card className="border border-white/10 bg-black p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-[#FF5A1F]/10 text-[#FF5A1F]">
              <CalendarDays className="size-5" aria-hidden="true" />
            </span>

            <div>
              <h2 className="font-bold text-white">
                Your business workspace is ready
              </h2>
              <p className="mt-1 text-sm text-white/45">
                Create your first event to start managing tickets and sales.
              </p>
            </div>
          </div>

          <Link
            to="/seller/events/new"
            className="inline-flex items-center gap-2 text-sm font-bold text-[#FF5A1F] hover:text-white"
          >
            Create event
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
      </Card>
    );
  }

  return (
    <section className="space-y-5" aria-label="Business performance">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#FF5A1F]">
            Performance
          </p>
          <h2 className="mt-1 text-xl font-black text-white">
            Last seven days
          </h2>
        </div>

        <span className="text-xs text-white/35">
          Compared with the previous seven days
        </span>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <Stat
          label="Tickets sold"
          figure={d.week.tickets}
          display={String(d.week.tickets.value)}
          detail="Last 7 days"
        />

        <Stat
          label="Revenue"
          figure={d.week.revenueCents}
          display={formatMoney(d.week.revenueCents.value, d.currency)}
          detail="Last 7 days"
        />

        <Stat
          label="Orders"
          figure={d.week.orders}
          display={String(d.week.orders.value)}
          detail="Last 7 days"
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card className="border border-white/10 bg-black p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#FF5A1F]">
                Action centre
              </p>
              <h3 className="mt-1 text-lg font-black text-white">
                Needs your attention
              </h3>
            </div>

            {hasAttention ? (
              <AlertTriangle
                className="size-5 text-[#FF5A1F]"
                aria-hidden="true"
              />
            ) : (
              <CheckCircle2
                className="size-5 text-white/45"
                aria-hidden="true"
              />
            )}
          </div>

          {hasAttention ? (
            <ul className="mt-4 divide-y divide-white/10">
              {a.refunds.events.map((event) => (
                <QueueRow
                  key={`refund-${event.id}`}
                  to={`/seller/events/${event.id}/refunds`}
                  badge="Review"
                >
                  <strong className="text-white">{event.count}</strong>{" "}
                  refund {event.count === 1 ? "request" : "requests"} waiting
                  for {event.title}
                </QueueRow>
              ))}

              {a.waitlist.events.map((event) => (
                <QueueRow
                  key={`waitlist-${event.id}`}
                  to={`/seller/events/${event.id}/waitlist`}
                  badge="Waitlist"
                >
                  <strong className="text-white">{event.count}</strong>{" "}
                  {event.count === 1 ? "person is" : "people are"} waiting
                  for tickets: {event.title}
                </QueueRow>
              ))}

              {a.needsChanges.map((event) => (
                <QueueRow
                  key={`changes-${event.id}`}
                  to={`/seller/events/${event.id}`}
                  badge="Fix event"
                >
                  {event.status === "REJECTED"
                    ? `${event.title} was not approved`
                    : `${event.title} was taken down`}
                </QueueRow>
              ))}

              {a.emptyDrafts.map((event) => (
                <QueueRow
                  key={`draft-${event.id}`}
                  to={`/seller/events/${event.id}/tickets`}
                  badge="Add tickets"
                >
                  {event.title} has no tickets configured yet
                </QueueRow>
              ))}
            </ul>
          ) : (
            <div className="mt-5 rounded-lg border border-white/10 bg-white/3 p-4">
              <p className="flex items-center gap-2 text-sm font-semibold text-white">
                <CheckCircle2
                  className="size-4 text-[#FF5A1F]"
                  aria-hidden="true"
                />
                You're all caught up.
              </p>
              <p className="mt-1 text-xs text-white/45">
                No outstanding refund, waitlist or event-change actions.
              </p>
            </div>
          )}
        </Card>

        <Card className="border border-white/10 bg-black p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#FF5A1F]">
                Event pipeline
              </p>
              <h3 className="mt-1 text-lg font-black text-white">
                Coming up
              </h3>
            </div>

            <CalendarDays
              className="size-5 text-[#FF5A1F]"
              aria-hidden="true"
            />
          </div>

          {d.upcoming.length === 0 ? (
            <p className="mt-5 rounded-lg border border-white/10 bg-white/3 p-4 text-sm text-white/45">
              No upcoming live events. Publish an event and it will appear
              here.
            </p>
          ) : (
            <ul className="mt-4 space-y-2">
              {d.upcoming.map((event) => {
                const percent =
                  event.capacity > 0
                    ? Math.min(
                        100,
                        Math.round((event.taken / event.capacity) * 100),
                      )
                    : 0;

                return (
                  <li key={event.id}>
                    <Link
                      to={`/seller/events/${event.id}/sales`}
                      className="block rounded-lg border border-white/10 p-3 transition-colors hover:border-[#FF5A1F]/50 hover:bg-white/3"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <span className="min-w-0 truncate text-sm font-bold text-white">
                          {event.title}
                        </span>

                        {event.status === "SOLD_OUT" ? (
                          <Badge tone="ok">Sold out</Badge>
                        ) : (
                          <span className="shrink-0 text-xs font-bold text-[#FF5A1F] tabular-nums">
                            {percent}% sold
                          </span>
                        )}
                      </div>

                      <p className="mt-2 flex items-center gap-1.5 text-xs text-white/45">
                        <CalendarDays
                          className="size-3.5 text-[#FF5A1F]"
                          aria-hidden="true"
                        />
                        {formatDateTime(event.startsAt)} · {event.city}
                      </p>

                      <div
                        className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10"
                        aria-hidden="true"
                      >
                        <div
                          className="h-full rounded-full bg-[#FF5A1F]"
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}

          {d.activeEvents > d.upcoming.length ? (
            <p className="mt-3 text-xs text-white/35">
              {d.activeEvents} live events in total. Other events are listed
              in your event portfolio.
            </p>
          ) : null}
        </Card>
      </div>
    </section>
  );
}

/*
 * END OF FILE: frontend/src/components/seller/SellerOverview.tsx
 */