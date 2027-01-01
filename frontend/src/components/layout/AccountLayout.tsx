
/*
 * PROJECT: Ticket Take It
 * PATH: frontend/src/components/layout/AccountLayout.tsx
 * STATUS: PURE CONTRAST ACCOUNT NAVIGATION
 * PURPOSE: Provide consistent navigation for the signed-in customer area.
 * DETAILED EXPLANATION:
 * - Applies the black, white and electric orange brand identity.
 * - Makes the active account section clearly identifiable.
 * - Preserves role-based navigation for administrators.
 * - Preserves the incoming ticket transfer count.
 * - Preserves all existing account route destinations.
 * - Keeps nested account pages rendered through Outlet.
 */

import { NavLink, Outlet } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  Ticket,
  ReceiptText,
  ArrowLeftRight,
  Repeat2,
  Bookmark,
  Settings,
} from "lucide-react";
import { api } from "../../lib/api";
import { cx } from "../../lib/cx";
import { useAuth } from "../../lib/authStore";
import type { TransfersOverview } from "../../lib/transfers";

const tabs = [
  {
    to: "/account/tickets",
    label: "My tickets",
    icon: Ticket,
  },
  {
    to: "/account/orders",
    label: "My orders",
    icon: ReceiptText,
  },
  {
    to: "/account/transfers",
    label: "Transfers",
    icon: ArrowLeftRight,
  },
  {
    to: "/account/resale",
    label: "Resale",
    icon: Repeat2,
  },
  {
    to: "/account/saved",
    label: "Saved",
    icon: Bookmark,
  },
];

const settingsTab = {
  to: "/account/settings",
  label: "Settings",
  icon: Settings,
};

export default function AccountLayout() {
  const user = useAuth((state) => state.user);

  const transfers = useQuery({
    queryKey: ["transfers"],
    queryFn: () => api.get<TransfersOverview>("/transfers"),
    refetchInterval: 60_000,
  });

  const waiting = transfers.data?.incoming.length ?? 0;

  const visibleTabs = user?.role === "ADMIN" ? [] : tabs;

  return (
    <div className="mx-auto min-h-[70vh] max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      <header className="mb-8 border-b border-line pb-7">
        <p className="text-xs font-bold tracking-[0.22em] text-brand uppercase">
          Ticket Take It
        </p>

        <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-3xl font-black tracking-tight text-fg sm:text-4xl">
              My account<span className="text-brand">.</span>
            </h1>

            <p className="mt-2 text-sm text-muted">
              {user?.email}
            </p>
          </div>

          <p className="text-xs font-semibold tracking-wider text-muted uppercase">
            Your tickets. Your events. Your account.
          </p>
        </div>
      </header>

      <nav
        className="mb-9 -mx-4 flex gap-2 overflow-x-auto border-b border-line px-4 pb-4 sm:mx-0 sm:px-0"
        aria-label="Account navigation"
      >
        {visibleTabs.map((tab) => {
          const Icon = tab.icon;

          return (
            <NavLink
              key={tab.to}
              to={tab.to}
              className={({ isActive }) =>
                cx(
                  "relative flex shrink-0 items-center gap-2 border px-4 py-3 text-sm font-bold transition-colors",
                  isActive
                    ? "border-brand bg-brand text-black"
                    : "border-line bg-black text-muted hover:border-white hover:text-white",
                )
              }
            >
              <Icon className="size-4" aria-hidden="true" />

              <span>{tab.label}</span>

              {tab.to === "/account/transfers" && waiting > 0 ? (
                <span
                  className="ml-1 inline-flex min-w-5 items-center justify-center rounded-full bg-black px-1.5 py-0.5 text-xs font-black text-brand"
                  aria-label={`${waiting} incoming transfers waiting`}
                >
                  {waiting}
                </span>
              ) : null}
            </NavLink>
          );
        })}

        <NavLink
          to={settingsTab.to}
          className={({ isActive }) =>
            cx(
              "ml-auto flex shrink-0 items-center gap-2 border px-4 py-3 text-sm font-bold transition-colors",
              isActive
                ? "border-brand bg-brand text-black"
                : "border-line bg-black text-muted hover:border-white hover:text-white",
            )
          }
        >
          <Settings className="size-4" aria-hidden="true" />
          <span>{settingsTab.label}</span>
        </NavLink>
      </nav>

      <main>
        <Outlet />
      </main>
    </div>
  );
}

/*
 * END OF FILE: frontend/src/components/layout/AccountLayout.tsx
 */
