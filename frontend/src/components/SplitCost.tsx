// ==========================================
// FILE: frontend/src/components/SplitCost.tsx
// PURPOSE: Works out each friend's share of an order and writes the message asking for it.
// ==========================================
import { useState } from "react";
import { formatMoney } from "../lib/format";
import Card from "./ui/Card";

interface Props {
  title: string;
  totalCents: number;
  currency: string;
  people: number; // starting guess: the number of tickets
}

export default function SplitCost({ title, totalCents, currency, people }: Props) {
  const [count, setCount] = useState(Math.min(Math.max(people, 2), 50));
  // Rounded up to a whole shilling, so the shares always cover the total.
  const share = Math.ceil(totalCents / count / 100) * 100;
  const message = `${title}: your share of the tickets is ${formatMoney(share, currency)}. Send it to me when you can.`;

  return (
    <Card className="mt-6 p-5">
      <h3 className="font-semibold text-fg">Split the cost</h3>
      <div className="mt-3 flex flex-wrap items-center gap-4 text-sm">
        <label className="flex items-center gap-2 text-muted">
          People paying
          <select value={count} onChange={(e) => setCount(Number(e.target.value))} className="rounded-lg border border-line bg-ink px-2 py-1.5 text-fg">
            {Array.from({ length: 49 }, (_, i) => i + 2).map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
        <span className="text-fg">
          <span className="font-bold">{formatMoney(share, currency)}</span> each
        </span>
        <a className="font-semibold text-gold underline" href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer">
          Ask on WhatsApp
        </a>
      </div>
    </Card>
  );
}
// ==========================================
// END OF FILE: frontend/src/components/SplitCost.tsx
// ==========================================