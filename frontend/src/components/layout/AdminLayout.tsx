
/*
 * PROJECT: Ticket Take It
 * PATH: frontend/src/components/layout/AdminLayout.tsx
 * STATUS: Dedicated administration control-centre redesign
 * PURPOSE: Give administrators a distinct platform oversight interface.
 * DETAILED EXPLANATION:
 * - Establishes a separate administration navigation hierarchy.
 * - Surfaces operational queues and pending-work counts.
 * - Includes direct access to users, sellers, events, orders, refunds,
 *   payouts, resale, reviews, audit logs and system operations.
 * - Preserves two-factor enforcement and existing API queries.
 * - Preserves ReviewWarnings on the event administration page.
 * - Keeps all existing admin route destinations and nested page rendering.
 */

import { useQuery } from "@tanstack/react-query";
import {
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
} from "react-router-dom";

import {
  Activity,
  AlertTriangle,
  CalendarDays,
  ChevronRight,
  ClipboardList,
  CreditCard,
  LayoutDashboard,
  Receipt,
  Repeat2,
  ScrollText,
  Settings,
  ShieldCheck,
  Star,
  Store,
  Users,
  Wallet,
} from "lucide-react";

import { api } from "../../lib/api";
import { useAuth } from "../../lib/authStore";
import { cx } from "../../lib/cx";
import type { AdminStats } from "../../lib/adminTypes";
import type { OwedProceeds } from "../../lib/resale";

import ReviewWarnings from "../admin/ReviewWarnings";
import Button from "../ui/Button";
import Card from "../ui/Card";

const navigation = [
  {
    label: "Platform",
    items: [
      {
        to: "/admin",
        label: "Overview",
        icon: LayoutDashboard,
        end: true,
      },
      {
        to: "/admin/users",
        label: "Users",
        icon: Users,
      },
      {
        to: "/admin/sellers",
        label: "Seller approvals",
        icon: Store,
        countKey: "pendingSellers",
      },
      {
        to: "/admin/events",
        label: "Event moderation",
        icon: CalendarDays,
        countKey: "pendingEvents",
      },
    ],
  },
  {
    label: "Transactions",
    items: [
      {
        to: "/admin/orders",
        label: "Orders",
        icon: Receipt,
      },
      {
        to: "/admin/refunds",
        label: "Refunds",
        icon: Repeat2,
        countKey: "paymentsNeedingRefund",
      },
      {
        to: "/admin/payouts",
        label: "Payouts",
        icon: Wallet,
      },
      {
        to: "/admin/resale",
        label: "Resale oversight",
        icon: CreditCard,
      },
    ],
  },
  {
    label: "Trust and operations",
    items: [
      {
        to: "/admin/reviews",
        label: "Reviews",
        icon: Star,
      },
      {
        to: "/admin/audit",
        label: "Audit log",
        icon: ScrollText,
      },
      {
        to: "/admin/system",
        label: "System operations",
        icon: Settings,
      },
    ],
  },
];

function Count({
  value,
}: {
  value: number | undefined;
}) {
  if (!value) return null;

  return (
    <span
      className="ml-auto inline-flex min-w-6 items-center justify-center rounded-md bg-black/15 px-1.5 py-1 text-[10px] font-black tabular-nums"
      aria-label={`${value} waiting`}
    >
      {value}
    </span>
  );
}

function AdminNavigation({
  mobile = false,
  stats,
  resaleCount,
}: {
  mobile?: boolean;
  stats: AdminStats | undefined;
  resaleCount: number | undefined;
}) {
  return (
    <nav
      aria-label="Administration navigation"
      className={
        mobile
          ? "flex gap-2 overflow-x-auto pb-2"
          : "space-y-7"
      }
    >
      {navigation.map((group) => (
        <section
          key={group.label}
          className={mobile ? "contents" : ""}
        >
          {!mobile ? (
            <h2 className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.2em] text-white/35">
              {group.label}
            </h2>
          ) : null}

          <div className={mobile ? "flex gap-2" : "space-y-1"}>
            {group.items.map((item) => {
              const Icon = item.icon;

              let count: number | undefined;

              if (item.countKey === "pendingSellers") {
                count = stats?.pendingSellers;
              } else if (item.countKey === "pendingEvents") {
                count = stats?.pendingEvents;
              } else if (
                item.countKey === "paymentsNeedingRefund"
              ) {
                count = stats?.paymentsNeedingRefund;
              } else if (item.to === "/admin/resale") {
                count = resaleCount;
              }

              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    cx(
                      "group flex shrink-0 items-center gap-3 border text-sm font-semibold transition-colors",
                      mobile
                        ? "rounded-lg px-3 py-2.5"
                        : "w-full rounded-lg px-3 py-3",
                      isActive
                        ? "border-[#FF5A1F]/40 bg-[#FF5A1F] text-black"
                        : "border-transparent text-white/60 hover:border-white/10 hover:bg-white/4 hover:text-white",
                    )
                  }
                >
                  <Icon
                    className="size-4 shrink-0"
                    aria-hidden="true"
                  />

                  <span>{item.label}</span>

                  <Count value={count} />

                  {!mobile ? (
                    <ChevronRight
                      className="size-4 shrink-0 opacity-0 transition-opacity group-hover:opacity-60"
                      aria-hidden="true"
                    />
                  ) : null}
                </NavLink>
              );
            })}
          </div>
        </section>
      ))}
    </nav>
  );
}

export default function AdminLayout() {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const mustSetUpTwoFactor = useAuth(
    (state) => state.user?.twoFactorRequired === true,
  );

  const stats = useQuery({
    queryKey: ["admin-stats"],
    queryFn: () => api.get<AdminStats>("/admin/stats"),
    refetchInterval: 60_000,
    enabled: !mustSetUpTwoFactor,
  });

  const resaleOwed = useQuery({
    queryKey: ["admin-resale-owed"],
    queryFn: () => api.get<OwedProceeds[]>("/resale/admin/owed"),
    refetchInterval: 60_000,
    enabled: !mustSetUpTwoFactor,
  });

  if (mustSetUpTwoFactor) {
    return (
      <div className="min-h-screen bg-black px-4 py-16 text-white sm:px-6">
        <div className="mx-auto max-w-2xl">
          <Card className="border border-white/10 bg-black p-8">
            <div className="flex size-12 items-center justify-center rounded-xl bg-[#FF5A1F] text-black">
              <ShieldCheck className="size-6" aria-hidden="true" />
            </div>

            <p className="mt-6 text-xs font-bold uppercase tracking-[0.2em] text-[#FF5A1F]">
              Administration security
            </p>

            <h1 className="mt-2 text-2xl font-black text-white">
              Two-factor sign-in is required
            </h1>

            <p className="mt-3 text-sm leading-6 text-white/60">
              Administrator accounts can manage users, sellers,
              transactions and platform operations. A second
              authentication step is required to protect these
              capabilities.
            </p>

            <Button
              className="mt-6"
              onClick={() => navigate("/account/settings")}
            >
              Set up two-factor sign-in
            </Button>
          </Card>
        </div>
      </div>
    );
  }

  const pendingWork =
    (stats.data?.pendingSellers ?? 0) +
    (stats.data?.pendingEvents ?? 0) +
    (stats.data?.paymentsNeedingRefund ?? 0);

  return (
    <div className="min-h-screen bg-black text-white">
      <header className="border-b border-white/10 bg-black">
        <div className="mx-auto flex max-w-[1700px] items-center justify-between gap-4 px-4 py-5 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#FF5A1F] text-black">
              <ShieldCheck className="size-5" aria-hidden="true" />
            </span>

            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#FF5A1F]">
                Ticket Take It
              </p>
              <h1 className="truncate text-lg font-black text-white">
                Administration control centre
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-2 rounded-lg border border-white/10 px-3 py-2 sm:flex">
              <span className="size-2 rounded-full bg-[#FF5A1F]" />
              <span className="text-xs font-semibold text-white/65">
                Platform oversight
              </span>
            </div>

            <span className="rounded-full border border-[#FF5A1F]/40 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[#FF5A1F]">
              Admin
            </span>

            <NavLink
              to="/"
              className="hidden text-xs font-semibold text-white/50 transition-colors hover:text-[#FF5A1F] sm:block"
            >
              Public site
            </NavLink>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-[1700px] lg:grid-cols-[265px_minmax(0,1fr)]">
        <aside className="hidden border-r border-white/10 px-5 py-8 lg:block">
          <div className="mb-8 rounded-xl border border-white/10 bg-white/3 p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/35">
                Operations status
              </p>
              <Activity
                className="size-4 text-[#FF5A1F]"
                aria-hidden="true"
              />
            </div>

            <p className="mt-3 text-3xl font-black tabular-nums text-white">
              {stats.data ? pendingWork : "—"}
            </p>

            <p className="mt-1 text-xs text-white/45">
              Items requiring attention
            </p>

            {pendingWork > 0 ? (
              <p className="mt-3 flex items-center gap-2 text-xs font-semibold text-[#FF5A1F]">
                <AlertTriangle
                  className="size-3.5"
                  aria-hidden="true"
                />
                Review queue is active
              </p>
            ) : stats.data ? (
              <p className="mt-3 text-xs font-semibold text-white/50">
                No pending priority items
              </p>
            ) : null}
          </div>

          <AdminNavigation
            stats={stats.data}
            resaleCount={resaleOwed.data?.length}
          />

          <div className="mt-8 border-t border-white/10 pt-5">
            <p className="flex items-center gap-2 text-xs text-white/35">
              <ShieldCheck
                className="size-4 text-[#FF5A1F]"
                aria-hidden="true"
              />
              Restricted administrator access
            </p>
          </div>
        </aside>

        <div className="min-w-0 px-4 py-6 sm:px-6 lg:px-8 lg:py-9">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-5">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#FF5A1F]">
                Platform governance
              </p>

              <h2 className="mt-2 text-2xl font-black tracking-tight text-white sm:text-3xl">
                {pathname === "/admin"
                  ? "Platform overview"
                  : navigation
                      .flatMap((group) => group.items)
                      .find((item) =>
                        item.end
                          ? pathname === item.to
                          : pathname.startsWith(item.to),
                      )?.label ?? "Administration"}
              </h2>

              <p className="mt-1 text-sm text-white/45">
                Manage platform operations, trust and financial activity.
              </p>
            </div>

            <div className="flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2">
              <ClipboardList
                className="size-4 text-[#FF5A1F]"
                aria-hidden="true"
              />
              <span className="text-xs font-semibold text-white/65">
                {stats.data ? `${pendingWork} pending items` : "Loading queues"}
              </span>
            </div>
          </div>

          <div className="mb-7 lg:hidden">
            <AdminNavigation
              mobile
              stats={stats.data}
              resaleCount={resaleOwed.data?.length}
            />
          </div>

          {pathname === "/admin/events" ? (
            <div className="mb-6">
              <ReviewWarnings />
            </div>
          ) : null}

          <div className="min-w-0">
            <Outlet />
          </div>
        </div>
      </div>
    </div>
  );
}

/*
 * END OF FILE: frontend/src/components/layout/AdminLayout.tsx
 */
