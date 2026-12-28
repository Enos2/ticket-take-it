// ==========================================
// FILE: frontend/src/components/StickyTicketBar.tsx
// PURPOSE: On phones, keeps a "Get tickets" button within reach on the event page.
// ==========================================
import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api";
import { useAuth } from "../lib/authStore";
import { eventPricing } from "../lib/events";
import type { EventSummary } from "../lib/types";
import { buttonClasses } from "./ui/styles";

export default function StickyTicketBar({ slug }: { slug: string }) {
  const isAdmin = useAuth((s) => s.user?.role === "ADMIN");
  const { data } = useQuery({ queryKey: ["event", slug], queryFn: () => api.get<EventSummary>(`/events/${slug}`) });

  if (!data || isAdmin || !data.ticketTypes.some((t) => t.isActive)) return null;
  const pricing = eventPricing(data);
  if (pricing.soldOut) return null;

  return (
    // The right padding leaves room for the back-to-top button.
    <div className="sticky bottom-0 z-30 flex items-center justify-between gap-3 border-t border-line bg-panel py-3 pr-20 pl-4 lg:hidden">
      <span className="font-bold text-fg">{pricing.label}</span>
      <a href="#tickets" className={buttonClasses("primary", "md")}>
        Get tickets
      </a>
    </div>
  );
}
// ==========================================
// END OF FILE: frontend/src/components/StickyTicketBar.tsx
// ==========================================