// ==========================================
// FILE: frontend/src/components/layout/AdminLayout.tsx
// PURPOSE: Frame for the admin area, with tabs that show how much work is waiting. An admin without two-factor is sent to set it up first.
// ==========================================
import { useQuery } from "@tanstack/react-query";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { api } from "../../lib/api";
import { useAuth } from "../../lib/authStore";
import { cx } from "../../lib/cx";
import type { AdminStats } from "../../lib/adminTypes";
import type { OwedProceeds } from "../../lib/resale";
import Button from "../ui/Button";
import Card from "../ui/Card";

const tabClass = ({ isActive }: { isActive: boolean }) =>
  cx(
    "-mb-px flex shrink-0 items-center gap-2 border-b-2 px-1 pb-3 text-sm font-semibold transition-colors",
    isActive ? "border-gold text-gold" : "border-transparent text-muted hover:text-fg"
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

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <header className="mb-8">
        <p className="text-sm font-semibold tracking-widest text-gold uppercase">Admin area</p>
        <h1 className="mt-1 text-3xl font-extrabold text-fg">Ticket Take It control room</h1>
      </header>

      <nav className="mb-8 flex gap-6 overflow-x-auto border-b border-line" aria-label="Admin">
        <NavLink to="/admin" end className={tabClass}>
          Overview
        </NavLink>
        <NavLink to="/admin/sellers" className={tabClass}>
          Sellers
          <Count value={stats.data?.pendingSellers} />
        </NavLink>
        <NavLink to="/admin/events" className={tabClass}>
          Events
          <Count value={stats.data?.pendingEvents} />
        </NavLink>
        <NavLink to="/admin/orders" className={tabClass}>
          Orders
        </NavLink>
        <NavLink to="/admin/refunds" className={tabClass}>
          Refunds
          <Count value={stats.data?.paymentsNeedingRefund} />
        </NavLink>
        <NavLink to="/admin/payouts" className={tabClass}>
          Payouts
        </NavLink>
        <NavLink to="/admin/resale" className={tabClass}>
          Resale
          <Count value={resaleOwed.data?.length} />
        </NavLink>
        <NavLink to="/admin/reviews" className={tabClass}>
          Reviews
        </NavLink>
        <NavLink to="/admin/users" className={tabClass}>
          Users
        </NavLink>
        <NavLink to="/admin/audit" className={tabClass}>
          Audit log
        </NavLink>
        <NavLink to="/admin/system" className={tabClass}>
          System
        </NavLink>
      </nav>

      <Outlet />
    </div>
  );
}
// ==========================================
// END OF FILE: frontend/src/components/layout/AdminLayout.tsx
// ==========================================