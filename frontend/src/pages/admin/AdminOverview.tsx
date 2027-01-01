/*
 * PROJECT: Ticket Take It
 * PATH: frontend/src/pages/admin/AdminOverview.tsx
 * STATUS: Administration control-centre overview redesign
 * PURPOSE: Give administrators a clear operational view of the platform.
 * DETAILED EXPLANATION:
 * Preserves /admin/stats, platform analytics and payment reconciliation.
 * Highlights pending moderation, seller approvals and refund work.
 * Keeps the existing AdminStats response contract and currency handling.
 */

import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  CalendarCheck,
  CalendarDays,
  CheckCircle2,
  Receipt,
  Ticket,
  Users,
  Wallet,
} from "lucide-react";
import type { ReactNode } from "react";

import PlatformAnalytics from "../../components/PlatformAnalytics";
import ReconciliationPanel from "../../components/ReconciliationPanel";
import Alert from "../../components/ui/Alert";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import { PageSpinner } from "../../components/ui/Spinner";

import { api, errorMessage } from "../../lib/api";
import { revenueText } from "../../lib/admin";
import type { AdminStats } from "../../lib/adminTypes";
import { useTitle } from "../../lib/useTitle";

function Stat({
  icon: Icon,
  label,
  children,
  hint,
}: {
  icon: typeof Users;
  label: string;
  children: ReactNode;
  hint?: string;
}) {
  return (
    <Card className="border border-white/10 bg-black p-5">
      <div className="flex items-center gap-2 text-xs font-semibold text-white/45">
        <Icon className="size-4 text-[#FF5A1F]" aria-hidden="true" />
        {label}
      </div>

      <div className="mt-3 text-2xl font-black text-white tabular-nums">
        {children}
      </div>

      {hint ? (
        <p className="mt-1 text-xs text-white/35">{hint}</p>
      ) : null}
    </Card>
  );
}

function AttentionLink({
  to,
  title,
  description,
  count,
}: {
  to: string;
  title: string;
  description: string;
  count: number;
}) {
  return (
    <Link
      to={to}
      className="group flex items-center justify-between gap-4 rounded-xl border border-white/10 bg-black p-4 transition-colors hover:border-[#FF5A1F]/50 hover:bg-white/3"
    >
      <div className="flex min-w-0 items-start gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#FF5A1F]/10 text-[#FF5A1F]">
          <AlertTriangle className="size-4" aria-hidden="true" />
        </span>

        <span className="min-w-0">
          <span className="block text-sm font-bold text-white">
            {title}
          </span>
          <span className="mt-1 block text-xs leading-5 text-white/45">
            {description}
          </span>
        </span>
      </div>

      <span className="flex shrink-0 items-center gap-2">
        <span className="rounded-md bg-[#FF5A1F] px-2.5 py-1.5 text-xs font-black tabular-nums text-black">
          {count}
        </span>
        <ArrowRight
          className="size-4 text-white/25 transition-colors group-hover:text-[#FF5A1F]"
          aria-hidden="true"
        />
      </span>
    </Link>
  );
}

export default function AdminOverview() {
  useTitle("Administration overview");

  const query = useQuery({
    queryKey: ["admin-stats"],
    queryFn: () => api.get<AdminStats>("/admin/stats"),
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

  const s = query.data;

  const needsAttention =
    s.pendingSellers > 0 ||
    s.pendingEvents > 0 ||
    s.paymentsNeedingRefund > 0;

  return (
    <div className="space-y-9">
      <section aria-labelledby="admin-attention-heading">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#FF5A1F]">
              Platform operations
            </p>

            <h2
              id="admin-attention-heading"
              className="mt-1 text-xl font-black text-white"
            >
              Priority review queue
            </h2>
          </div>

          <span className="text-xs text-white/35">
            Automatically refreshed every minute
          </span>
        </div>

        {needsAttention ? (
          <div className="grid gap-3 xl:grid-cols-3">
            {s.pendingEvents > 0 ? (
              <AttentionLink
                to="/admin/events"
                title="Event moderation"
                description="Events are waiting for an approval decision."
                count={s.pendingEvents}
              />
            ) : null}

            {s.pendingSellers > 0 ? (
              <AttentionLink
                to="/admin/sellers"
                title="Seller applications"
                description="Business accounts are waiting for review."
                count={s.pendingSellers}
              />
            ) : null}

            {s.paymentsNeedingRefund > 0 ? (
              <AttentionLink
                to="/admin/refunds"
                title="Refund operations"
                description="Payments require refund processing or review."
                count={s.paymentsNeedingRefund}
              />
            ) : null}
          </div>
        ) : (
          <Card className="border border-white/10 bg-black p-5">
            <p className="flex items-center gap-2 text-sm font-semibold text-white">
              <CheckCircle2
                className="size-5 text-[#FF5A1F]"
                aria-hidden="true"
              />
              No priority review items are currently waiting.
            </p>
            <p className="mt-1 pl-7 text-xs text-white/40">
              Continue monitoring platform activity and financial operations.
            </p>
          </Card>
        )}
      </section>

      <section aria-labelledby="admin-metrics-heading">
        <div className="mb-4">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#FF5A1F]">
            Platform snapshot
          </p>

          <h2
            id="admin-metrics-heading"
            className="mt-1 text-xl font-black text-white"
          >
            Key platform figures
          </h2>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <Stat
            icon={Wallet}
            label="Recorded revenue"
            hint="Paid orders, before refunds"
          >
            {s.revenue.length === 0 ? (
              "0"
            ) : (
              <ul className="space-y-1">
                {s.revenue.map((revenue) => (
                  <li key={revenue.currency}>
                    {revenueText(revenue.totalCents, revenue.currency)}
                  </li>
                ))}
              </ul>
            )}
          </Stat>

          <Stat icon={Receipt} label="Paid orders">
            {s.paidOrders.toLocaleString()}
          </Stat>

          <Stat icon={Ticket} label="Tickets issued" hint="Valid and used">
            {s.ticketsIssued.toLocaleString()}
          </Stat>

          <Stat
            icon={CalendarDays}
            label="Events"
            hint={`${s.publishedEvents.toLocaleString()} currently on sale`}
          >
            {s.events.toLocaleString()}
          </Stat>

          <Stat
            icon={CalendarCheck}
            label="Events awaiting review"
          >
            {s.pendingEvents.toLocaleString()}
          </Stat>

          <Stat icon={Users} label="Registered accounts">
            {s.users.toLocaleString()}
          </Stat>
        </div>
      </section>

      <section className="space-y-4">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#FF5A1F]">
            Financial controls
          </p>

          <h2 className="mt-1 text-xl font-black text-white">
            Payment reconciliation
          </h2>

          <p className="mt-1 text-sm text-white/45">
            Identify discrepancies between orders and payment records.
          </p>
        </div>

        <ReconciliationPanel />
      </section>

      <section className="space-y-4">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#FF5A1F]">
            Business intelligence
          </p>

          <h2 className="mt-1 text-xl font-black text-white">
            Platform analytics
          </h2>

          <p className="mt-1 text-sm text-white/45">
            Review sales performance, leading events, organisers and payment
            methods.
          </p>
        </div>

        <PlatformAnalytics />
      </section>

      <Card className="border border-white/10 bg-black p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#FF5A1F]">
              Administration
            </p>

            <h2 className="mt-1 font-bold text-white">
              Need to investigate a platform record?
            </h2>

            <p className="mt-1 text-xs text-white/45">
              Open the audit log to review recorded administrative activity.
            </p>
          </div>

          <Link
            to="/admin/audit"
            className="inline-flex items-center gap-2 rounded-lg border border-white/15 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:border-[#FF5A1F] hover:text-[#FF5A1F]"
          >
            Open audit log
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
      </Card>
    </div>
  );
}

/*
 * END OF FILE: frontend/src/pages/admin/AdminOverview.tsx
 */