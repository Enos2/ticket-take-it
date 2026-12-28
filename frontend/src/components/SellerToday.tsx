// ==========================================
// FILE: frontend/src/components/SellerToday.tsx
// PURPOSE: On event day, puts the scanner and live numbers one tap away.
// ==========================================
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { api } from "../lib/api";
import { useNow } from "../lib/useNow";
import type { SellerEventListItem } from "../lib/types";

// Calendar day in Nairobi (UTC+3).
const day = (time: number) => new Date(time + 3 * 3_600_000).toISOString().slice(0, 10);

export default function SellerToday() {
  const now = useNow();
  const { data } = useQuery({
    queryKey: ["seller-today"],
    queryFn: () => api.list<SellerEventListItem>("/sellers/events?page=1&limit=50&status=PUBLISHED"),
  });

  // Started today or earlier, and not over yet.
  const today = (data?.items ?? []).filter(
    (e) => day(new Date(e.startsAt).getTime()) <= day(now) && new Date(e.endsAt).getTime() > now
  );
  if (today.length === 0) return null;

  return (
    <div className="mx-auto mt-6 w-full max-w-6xl space-y-2 px-4 sm:px-6">
      {today.map((e) => (
        <p key={e.id} className="flex flex-wrap items-center gap-4 rounded-2xl border border-gold bg-panel p-4 text-sm text-fg">
          <span className="font-bold">Today: {e.title}</span>
          <Link to="/scan" className="font-semibold text-gold underline">
            Scan tickets
          </Link>
          <Link to={`/scan/${e.id}/live`} className="font-semibold text-gold underline">
            Live attendance
          </Link>
        </p>
      ))}
    </div>
  );
}
// ==========================================
// END OF FILE: frontend/src/components/SellerToday.tsx
// ==========================================