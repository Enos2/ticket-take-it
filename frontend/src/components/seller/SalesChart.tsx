// ==========================================
// FILE: frontend/src/components/seller/SalesChart.tsx
// PURPOSE: A bar chart of sales per day, drawn as plain SVG so it needs no chart library.
// ==========================================
import { formatMoney } from "../../lib/format";
import { shortDay } from "../../lib/analytics";
import type { SalesDay } from "../../lib/analytics";

export type Metric = "tickets" | "revenue";

const WIDTH = 720;
const HEIGHT = 240;
const PAD = { top: 12, right: 8, bottom: 28, left: 8 };

// A round number just above the biggest bar, so the top of the chart is a clean value.
function niceMax(value: number): number {
  if (value <= 0) return 1;
  const magnitude = 10 ** Math.floor(Math.log10(value));
  const step = [1, 2, 5, 10].map((m) => m * magnitude).find((m) => m >= value) ?? value;
  return step;
}

export default function SalesChart({ days, metric, currency }: { days: SalesDay[]; metric: Metric; currency: string }) {
  const valueOf = (d: SalesDay) => (metric === "tickets" ? d.tickets : d.revenueCents);
  const label = (v: number) => (metric === "tickets" ? `${v} ${v === 1 ? "ticket" : "tickets"}` : formatMoney(v, currency));

  const top = niceMax(Math.max(0, ...days.map(valueOf)));
  const innerW = WIDTH - PAD.left - PAD.right;
  const innerH = HEIGHT - PAD.top - PAD.bottom;
  const slot = innerW / Math.max(days.length, 1);
  const barW = Math.max(2, Math.min(28, slot * 0.7));

  // Date labels: the first, the middle and the last, so they never overlap.
  const labelAt = new Set([0, Math.floor((days.length - 1) / 2), days.length - 1]);

  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      className="h-auto w-full"
      role="img"
      aria-label={`${metric === "tickets" ? "Tickets sold" : "Revenue"} per day, from ${days[0] ? shortDay(days[0].day) : "the first sale"} to ${
        days.length ? shortDay(days[days.length - 1].day) : "today"
      }`}
    >
      {/* lines at 0, half and the top value */}
      {[0, 0.5, 1].map((fraction) => {
        const y = PAD.top + innerH - innerH * fraction;
        return <line key={fraction} x1={PAD.left} x2={WIDTH - PAD.right} y1={y} y2={y} className="stroke-line" strokeWidth={1} strokeDasharray={fraction === 0 ? undefined : "3 4"} />;
      })}

      {days.map((d, i) => {
        const value = valueOf(d);
        const h = (value / top) * innerH;
        const x = PAD.left + slot * i + (slot - barW) / 2;
        return (
          <g key={d.day}>
            <rect x={x} y={PAD.top + innerH - h} width={barW} height={Math.max(h, value > 0 ? 1 : 0)} rx={2} className="fill-gold">
              <title>{`${shortDay(d.day)}: ${label(value)}`}</title>
            </rect>
            {labelAt.has(i) ? (
              <text x={PAD.left + slot * i + slot / 2} y={HEIGHT - 8} textAnchor={i === 0 ? "start" : i === days.length - 1 ? "end" : "middle"} className="fill-muted text-[11px]">
                {shortDay(d.day)}
              </text>
            ) : null}
          </g>
        );
      })}

      <text x={PAD.left} y={PAD.top - 2} className="fill-muted text-[11px]">
        {label(top)}
      </text>
    </svg>
  );
}
// ==========================================
// END OF FILE: frontend/src/components/seller/SalesChart.tsx
// ==========================================