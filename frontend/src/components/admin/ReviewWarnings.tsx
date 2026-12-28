// ==========================================
// FILE: frontend/src/components/admin/ReviewWarnings.tsx
// PURPOSE: Points out submitted events that deserve a closer look before approval.
// ==========================================
import { useQuery } from "@tanstack/react-query";
import Alert from "../ui/Alert";
import { api } from "../../lib/api";
import { useNow } from "../../lib/useNow";
import type { AdminEvent } from "../../lib/adminTypes";

const DAY_MS = 24 * 60 * 60 * 1000;

function problemsWith(event: AdminEvent, now: number): string[] {
  const out: string[] = [];
  if (!event.bannerUrl) out.push("no banner picture");
  if (event.description.trim().length < 80) out.push("very short description");
  if (event.ticketTypes.length === 0) out.push("no ticket types");
  if (new Date(event.startsAt).getTime() - now < 2 * DAY_MS) out.push("starts within 2 days");
  if (/\b(?:\+?254|0)[17]\d{8}\b/.test(event.description)) out.push("phone number in the description (possible off-site payment)");
  return out;
}

export default function ReviewWarnings() {
  const now = useNow();
  const query = useQuery({
    queryKey: ["admin-events", "warnings"],
    queryFn: () => api.list<AdminEvent>("/admin/events?status=PENDING_REVIEW&page=1&limit=50"),
    refetchInterval: 60_000,
  });

  const flagged = (query.data?.items ?? [])
    .map((event) => ({ event, problems: problemsWith(event, now) }))
    .filter((f) => f.problems.length > 0);
  if (flagged.length === 0) return null;

  return (
    <div className="mb-6">
      <Alert variant="info">
        <p className="font-semibold">Check these carefully before approving:</p>
        <ul className="mt-2 space-y-1">
          {flagged.map(({ event, problems }) => (
            <li key={event.id}>
              <span className="font-semibold">{event.title}</span>: {problems.join(", ")}
            </li>
          ))}
        </ul>
      </Alert>
    </div>
  );
}
// ==========================================
// END OF FILE: frontend/src/components/admin/ReviewWarnings.tsx
// ==========================================