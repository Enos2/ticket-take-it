// ==========================================
// FILE: frontend/src/components/PaidShareBanner.tsx
// PURPOSE: Right after payment, invites the buyer to share the event with friends.
// ==========================================
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "react-router-dom";
import { api } from "../lib/api";
import { orderEvents } from "../lib/orders";
import type { Order } from "../lib/types";

export default function PaidShareBanner() {
  const { pathname, search } = useLocation();
  const [copied, setCopied] = useState<string | null>(null);

  const match = /^\/account\/orders\/([^/]+)$/.exec(pathname);
  const orderId = new URLSearchParams(search).get("paid") === "1" ? match?.[1] : undefined;

  const query = useQuery({
    queryKey: ["order-share", orderId],
    queryFn: () => api.get<Order>(`/orders/${orderId}`),
    enabled: Boolean(orderId),
  });

  const order = orderId ? query.data : undefined;
  const event = order?.status === "PAID" ? orderEvents(order)[0] : undefined;
  if (!event) return null;

  const url = `${window.location.origin}/events/${event.slug}`;
  const message = `I'm going to ${event.title}. Join me: ${url}`;

  return (
    <div role="status" className="flex flex-wrap items-center justify-center gap-4 border-b border-gold/40 bg-gold/10 px-4 py-2 text-sm text-fg">
      <span>You're going. Bring your friends.</span>
      <a className="font-semibold text-gold underline" href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer">
        Share on WhatsApp
      </a>
      <button
        type="button"
        className="font-semibold text-gold underline"
        onClick={() => {
          navigator.clipboard
            .writeText(url)
            .then(() => setCopied(url))
            .catch(() => setCopied(null));
        }}
      >
        {copied === url ? "Link copied" : "Copy link"}
      </button>
    </div>
  );
}
// ==========================================
// END OF FILE: frontend/src/components/PaidShareBanner.tsx
// ==========================================