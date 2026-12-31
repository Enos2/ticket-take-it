// ==========================================
// FILE: frontend/src/components/TicketBanner.tsx
// PURPOSE: The event's picture across the top of a ticket.
// ==========================================
import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api";
import type { TransferableTicket } from "../lib/transfers";
import type { EventSummary } from "../lib/types";

export default function TicketBanner({ ticketId }: { ticketId: string }) {
  const tickets = useQuery({ queryKey: ["my-tickets"], queryFn: () => api.get<TransferableTicket[]>("/orders/my-tickets") });
  const slug = tickets.data?.find((t) => t.id === ticketId)?.event.slug;
  const event = useQuery({ queryKey: ["event", slug], queryFn: () => api.get<EventSummary>(`/events/${slug}`), enabled: Boolean(slug) });
  const url = event.data?.bannerUrl;

  // Without a picture, the theme colours stand in for one.
  return (
    <div className="h-40 w-full bg-[radial-gradient(circle_at_20%_20%,rgba(var(--glow-a),0.6),transparent_60%),radial-gradient(circle_at_80%_80%,rgba(var(--glow-b),0.45),transparent_55%)] sm:h-48">
      {url ? <img src={url} alt="" loading="lazy" className="size-full object-cover" /> : null}
    </div>
  );
}
// ==========================================
// END OF FILE: frontend/src/components/TicketBanner.tsx
// ==========================================