// ==========================================
// FILE: frontend/src/components/seller/SalesForecast.tsx
// PURPOSE: Estimates from the last week's sales whether an event will sell out in time.
// ==========================================
import Card from "../ui/Card";
import { useNow } from "../../lib/useNow";
import type { EventSales } from "../../lib/analytics";

const DAY_MS = 24 * 60 * 60 * 1000;
const nairobiDay = (time: number) => new Date(time + 3 * 60 * 60 * 1000).toISOString().slice(0, 10);

export default function SalesForecast({ data, startsAt }: { data: EventSales; startsAt: string }) {
  const now = useNow();
  const daysLeft = Math.ceil((new Date(startsAt).getTime() - now) / DAY_MS);
  const { capacity, ticketsSold, compsIssued } = data.summary;
  const remaining = Math.max(0, capacity - ticketsSold - compsIssued);
  if (daysLeft <= 0 || capacity === 0) return null;

  // Today and the six days before it. Days without sales count as zero.
  const since = nairobiDay(now - 6 * DAY_MS);
  const lastWeek = data.byDay.filter((d) => d.day >= since).reduce((sum, d) => sum + d.tickets, 0);
  const perDay = lastWeek / 7;
  const projected = Math.min(remaining, Math.round(perDay * daysLeft));
  const percent = Math.round(((capacity - remaining + projected) / capacity) * 100);

  let headline: string;
  if (remaining === 0) headline = "Every ticket is taken.";
  else if (perDay === 0) headline = "No sales in the last 7 days. A promo code or an announcement could help.";
  else if (remaining / perDay <= daysLeft) headline = `At this pace you sell out in about ${Math.ceil(remaining / perDay)} days.`;
  else headline = `At this pace about ${percent}% of tickets will be gone by the event.`;

  return (
    <Card className="border-gold/40 p-5">
      <h3 className="text-sm font-semibold tracking-widest text-gold uppercase">Forecast</h3>
      <p className="mt-2 text-lg font-bold text-fg">{headline}</p>
      <p className="mt-1 text-xs text-muted">
        {perDay.toFixed(1)} tickets a day over the last 7 days, {remaining} left, {daysLeft} {daysLeft === 1 ? "day" : "days"} to go. This is an estimate,
        and sales often speed up near the date.
      </p>
    </Card>
  );
}
// ==========================================
// END OF FILE: frontend/src/components/seller/SalesForecast.tsx
// ==========================================