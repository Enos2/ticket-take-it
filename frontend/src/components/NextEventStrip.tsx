// ==========================================
// FILE: frontend/src/components/NextEventStrip.tsx
// PURPOSE: Counts down to the buyer's next event.
// ==========================================
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { api } from "../lib/api";
import { useNow } from "../lib/useNow";
import type { TransferableTicket } from "../lib/transfers";

export default function NextEventStrip() {
  const now = useNow();
  const { data } = useQuery({ queryKey: ["my-tickets"], queryFn: () => api.get<TransferableTicket[]>("/orders/my-tickets") });

  const next = (data ?? [])
    .filter((t) => t.status === "VALID" && t.event.status !== "CANCELLED" && new Date(t.event.startsAt).getTime() > now)
    .sort((a, b) => new Date(a.event.startsAt).getTime() - new Date(b.event.startsAt).getTime())[0];
  if (!next) return null;

  const hours = Math.floor((new Date(next.event.startsAt).getTime() - now) / 3_600_000);
  const wait = hours < 1 ? "in under an hour" : hours < 48 ? `in ${hours} ${hours === 1 ? "hour" : "hours"}` : `in ${Math.floor(hours / 24)} days`;

  return (
    <p className="border-b border-line bg-panel px-4 py-2 text-center text-sm text-fg">
      Next up: <span className="font-bold">{next.event.title}</span> {wait}.{" "}
      <Link to="/account/tickets" className="font-semibold text-gold underline">
        Show ticket
      </Link>
    </p>
  );
}
// ==========================================
// END OF FILE: frontend/src/components/NextEventStrip.tsx
// ==========================================