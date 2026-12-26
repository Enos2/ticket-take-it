// ==========================================
// FILE: frontend/src/components/PlatformAnalytics.tsx
// PURPOSE: Platform sales for the admin overview: totals, daily chart, leaders and payment methods.
// ==========================================
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import ExportCsvButton from "./ExportCsvButton";
import SalesChart from "./seller/SalesChart";
import type { Metric } from "./seller/SalesChart";
import Alert from "./ui/Alert";
import Button from "./ui/Button";
import Card from "./ui/Card";
import { PageSpinner } from "./ui/Spinner";
import { api, errorMessage } from "../lib/api";
import type { SalesDay } from "../lib/analytics";
import { formatMoney } from "../lib/format";

interface Leader {
  name: string;
  tickets: number;
  revenueCents: number;
}

interface Analytics {
  currency: string;
  otherCurrencies: string[];
  byDay: SalesDay[];
  topEvents: Leader[];
  topSellers: Leader[];
  payments: { provider: string; count: number }[];
  newUsers: number;
}

const PROVIDERS: Record<string, string> = { MPESA: "M-Pesa", PAYSTACK: "Paystack", STRIPE: "Stripe", MANUAL: "Manual" };
const heading = "text-sm font-semibold tracking-widest text-gold uppercase";

function Leaders({ title, rows, currency }: { title: string; rows: Leader[]; currency: string }) {
  return (
    <Card className="p-5">
      <h3 className={heading}>{title}</h3>
      {rows.length === 0 ? <p className="mt-3 text-sm text-muted">No sales in this period.</p> : null}
      <ul className="mt-3 divide-y divide-line text-sm">
        {rows.map((row, i) => (
          <li key={`${row.name}-${i}`} className="flex justify-between gap-3 py-2">
            <span className="truncate text-fg">{row.name}</span>
            <span className="shrink-0 text-muted tabular-nums">
              {row.tickets} · {formatMoney(row.revenueCents, currency)}
            </span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

export default function PlatformAnalytics() {
  const [days, setDays] = useState(30);
  const [metric, setMetric] = useState<Metric>("revenue");

  const query = useQuery({
    queryKey: ["admin-analytics", days],
    queryFn: () => api.get<Analytics>(`/admin/analytics?days=${days}`),
  });

  if (query.isPending) return <PageSpinner />;
  if (query.isError) return <Alert>{errorMessage(query.error)}</Alert>;

  const { currency, byDay, otherCurrencies, payments, newUsers, topEvents, topSellers } = query.data;
  const revenue = byDay.reduce((sum, d) => sum + d.revenueCents, 0);
  const orders = byDay.reduce((sum, d) => sum + d.orders, 0);
  const tickets = byDay.reduce((sum, d) => sum + d.tickets, 0);
  const paymentTotal = payments.reduce((sum, p) => sum + p.count, 0);

  const stats = [
    { label: "Sales", value: revenue === 0 ? "0" : formatMoney(revenue, currency) },
    { label: "Orders", value: String(orders) },
    { label: "Tickets", value: String(tickets) },
    { label: "Average order", value: orders === 0 ? "0" : formatMoney(Math.round(revenue / orders), currency) },
    { label: "New accounts", value: String(newUsers) },
  ];

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold text-fg">Sales in the last {days} days</h2>
        <div className="flex flex-wrap gap-2">
          {[7, 30, 90].map((n) => (
            <Button key={n} size="sm" variant={days === n ? "secondary" : "ghost"} aria-pressed={days === n} onClick={() => setDays(n)}>
              {n} days
            </Button>
          ))}
          <ExportCsvButton
            fileName={`platform-sales-${days}-days.csv`}
            headers={["Day", "Orders", "Tickets", "Sales", "Currency"]}
            rows={byDay.map((d) => [d.day, d.orders, d.tickets, (d.revenueCents / 100).toFixed(2), currency])}
          />
        </div>
      </div>

      {otherCurrencies.length > 0 ? <Alert variant="info">These figures count {currency} only, not {otherCurrencies.join(", ")}.</Alert> : null}

      <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {stats.map((s) => (
          <Card key={s.label} className="p-4">
            <p className="text-xs tracking-wide text-muted uppercase">{s.label}</p>
            <p className="mt-1 text-lg font-extrabold text-fg tabular-nums">{s.value}</p>
          </Card>
        ))}
      </div>

      <Card className="p-5">
        <div className="mb-4 flex gap-2">
          {(["revenue", "tickets"] as const).map((m) => (
            <Button key={m} size="sm" variant={metric === m ? "secondary" : "ghost"} aria-pressed={metric === m} onClick={() => setMetric(m)}>
              {m === "revenue" ? "Revenue" : "Tickets"}
            </Button>
          ))}
        </div>
        <SalesChart days={byDay} metric={metric} currency={currency} />
      </Card>

      <div className="grid gap-4 lg:grid-cols-3">
        <Leaders title="Top events" rows={topEvents} currency={currency} />
        <Leaders title="Top organisers" rows={topSellers} currency={currency} />
        <Card className="p-5">
          <h3 className={heading}>Payment methods</h3>
          {paymentTotal === 0 ? <p className="mt-3 text-sm text-muted">No payments in this period.</p> : null}
          <ul className="mt-3 space-y-3 text-sm">
            {payments.map((p) => (
              <li key={p.provider}>
                <div className="flex justify-between">
                  <span className="text-fg">{PROVIDERS[p.provider] ?? p.provider}</span>
                  <span className="text-muted tabular-nums">
                    {p.count} ({Math.round((p.count / paymentTotal) * 100)}%)
                  </span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-line">
                  <div className="h-full bg-gold" style={{ width: `${(p.count / paymentTotal) * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </section>
  );
}
// ==========================================
// END OF FILE: frontend/src/components/PlatformAnalytics.tsx
// ==========================================