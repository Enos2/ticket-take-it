// ==========================================
// FILE: frontend/src/components/AdminWeek.tsx
// PURPOSE: The last 7 days at a glance, across the top of the admin area.
// ==========================================
import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api";
import { formatMoney } from "../lib/format";

interface Week {
  currency: string;
  newUsers: number;
  byDay: { orders: number; tickets: number; revenueCents: number }[];
}

export default function AdminWeek() {
  const { data } = useQuery({ queryKey: ["admin-analytics", 7], queryFn: () => api.get<Week>("/admin/analytics?days=7") });
  if (!data) return null;

  const sum = (key: "orders" | "tickets" | "revenueCents") => data.byDay.reduce((total, d) => total + d[key], 0);
  const revenue = sum("revenueCents");

  return (
    <p className="border-b border-line bg-panel px-4 py-2 text-center text-sm text-fg">
      Last 7 days: <span className="font-bold">{revenue === 0 ? "0" : formatMoney(revenue, data.currency)}</span> in sales · {sum("orders")} orders ·{" "}
      {sum("tickets")} tickets · {data.newUsers} new accounts
    </p>
  );
}
// ==========================================
// END OF FILE: frontend/src/components/AdminWeek.tsx
// ==========================================