// ==========================================
// FILE: frontend/src/components/SellerChecklist.tsx
// PURPOSE: The steps a new seller still has to take.
// ==========================================
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { api } from "../lib/api";
import { useAuth } from "../lib/authStore";
import type { Earnings } from "../lib/financeTypes";
import type { SellerEventListItem } from "../lib/types";

export default function SellerChecklist() {
  const approved = useAuth((s) => s.user?.sellerProfile?.status === "APPROVED");

  const events = useQuery({
    queryKey: ["seller-checklist-events"],
    queryFn: () => api.list<SellerEventListItem>("/sellers/events?page=1&limit=1"),
    enabled: approved,
  });
  const earnings = useQuery({ queryKey: ["seller-earnings"], queryFn: () => api.get<Earnings>("/finance/earnings"), enabled: approved });

  if (!events.data || !earnings.data) return null;

  const todo = [
    events.data.meta.total === 0 ? { to: "/seller/events/new", label: "Create your first event" } : null,
    !earnings.data.payoutUpdatedAt ? { to: "/seller/earnings", label: "Add where to send your money" } : null,
  ].filter((step) => step !== null);
  if (todo.length === 0) return null;

  return (
    <div className="mx-auto mt-6 w-full max-w-6xl px-4 sm:px-6">
      <div className="rounded-2xl border border-gold/50 bg-panel p-5">
        <p className="font-bold text-fg">Finish setting up</p>
        <ul className="mt-2 space-y-1 text-sm">
          {todo.map((step) => (
            <li key={step.to}>
              <Link to={step.to} className="font-semibold text-gold underline">
                {step.label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
// ==========================================
// END OF FILE: frontend/src/components/SellerChecklist.tsx
// ==========================================