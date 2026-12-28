// ==========================================
// FILE: frontend/src/components/layout/AdminLayout.tsx
// PURPOSE: Frame for the admin area, with tabs that show how much work is waiting. An admin without two-factor is sent to set it up first.
// ==========================================
import { useQuery } from "@tanstack/react-query";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { api } from "../../lib/api";
import { useAuth } from "../../lib/authStore";
import { cx } from "../../lib/cx";
import type { AdminStats } from "../../lib/adminTypes";
import type { OwedProceeds } from "../../lib/resale";
import ReviewWarnings from "../admin/ReviewWarnings";
import Button from "../ui/Button";
import Card from "../ui/Card";

const tabClass = ({ isActive }: { isActive: boolean }) =>
  cx(
    "flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-colors",
    isActive ? "bg-gold text-ink" : "text-muted hover:bg-panel hover:text-fg"
  );

function Count({ value }: { value: number | undefined }) {
  if (!value) return null;
  return (
    <span className="rounded-full bg-brand px-2 py-0.5 text-xs font-bold text-white tabular-nums" aria-label={`${value} waiting`}>
      {value}
    </span>
  );
}

export default function AdminLayout() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  // The server refuses the admin area until two-factor is on, so there is no point asking it for numbers before then.
  const mustSetUpTwoFactor = useAuth((s) => s.user?.twoFactorRequired === true);

  const stats = useQuery({
    queryKey: ["admin-stats"],
    queryFn: () => api.get<AdminStats>("/admin/stats"),
    refetchInterval: 60_000,
    enabled: !mustSetUpTwoFactor,
  });

  // How many resale sellers are waiting to be paid.
  const resaleOwed = useQuery({
    queryKey: ["admin-resale-owed"],
    queryFn: () => api.get<OwedProceeds[]>("/resale/admin/owed"),
    refetchInterval: 60_000,
    enabled: !mustSetUpTwoFactor,
  });

  if (mustSetUpTwoFactor) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
        <Card className="p-8">
          <p className="text-sm font-semibold tracking-widest text-gold uppercase">Admin area</p>
          <h1 className="mt-2 text-2xl font-extrabold text-fg">Turn on two-factor sign-in first</h1>
          <p className="mt-3 text-sm text-muted">
            Admin accounts can move money and change other people&apos;s accounts, so they need a second step when signing in. It takes about a minute with an authenticator app on
            your phone, and you will get recovery codes in case you lose it.
          </p>
          <Button className="mt-6" onClick={() => navigate("/account/settings")}>
            Set up two-factor sign-in
          </Button>
        </Card>
      </div>
    );
  }

  const tabs: { to: string; label: string; count?: number }[] = [
    { to: "/admin", label: "Overview" },
    { to: "/admin/sellers", label: "Sellers", count: stats.data?.pendingSellers },
    { to: "/admin/events", label: "Events", count: stats.data?.pendingEvents },
    { to: "/admin/orders", label: "Orders" },
    { to: "/admin/refunds", label: "Refunds", count: stats.data?.paymentsNeedingRefund },
    { to: "/admin/payouts", label: "Payouts" },
    { to: "/admin/resale", label: "Resale", count: resaleOwed.data?.length },
    { to: "/admin/users", label: "Users" },
    { to: "/admin/audit", label: "Audit log" },
    { to: "/admin/system", label: "System" },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <header className="mb-8">
        <p className="text-sm font-semibold tracking-widest text-gold uppercase">Admin area</p>
        <h1 className="mt-1 text-3xl font-extrabold text-fg">Ticket Take It control room</h1>
      </header>

      <nav className="mb-8 flex gap-1 overflow-x-auto pb-2" aria-label="Admin">
        {tabs.map((tab) => (
          <NavLink key={tab.to} to={tab.to} end={tab.to === "/admin"} className={tabClass}>
            {tab.label}
            <Count value={tab.count} />
          </NavLink>
        ))}
      </nav>

      {pathname === "/admin/events" ? <ReviewWarnings /> : null}

      <Outlet />
    </div>
  );
}
// ==========================================
// END OF FILE: frontend/src/components/layout/AdminLayout.tsx
// ==========================================