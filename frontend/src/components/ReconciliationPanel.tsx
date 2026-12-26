// ==========================================
// FILE: frontend/src/components/ReconciliationPanel.tsx
// PURPOSE: Lists payments and orders that do not match, for an admin to check.
// ==========================================
import { useQuery } from "@tanstack/react-query";
import ExportCsvButton from "./ExportCsvButton";
import Alert from "./ui/Alert";
import Card from "./ui/Card";
import { api, errorMessage } from "../lib/api";
import { formatMoney } from "../lib/format";

interface Problem {
  id: string;
  kind: string;
  reference: string;
  amountCents: number;
  currency: string;
}

export default function ReconciliationPanel() {
  const query = useQuery({
    queryKey: ["admin-reconciliation"],
    queryFn: () => api.get<Problem[]>("/admin/analytics/reconciliation"),
  });

  if (query.isPending) return <p className="text-sm text-muted">Checking payments...</p>;
  if (query.isError) return <Alert>{errorMessage(query.error)}</Alert>;

  const problems = query.data;

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold text-fg">Payment check, last 30 days</h2>
        <ExportCsvButton
          fileName="payment-check.csv"
          headers={["Problem", "Order", "Amount", "Currency"]}
          rows={problems.map((p) => [p.kind, p.reference, (p.amountCents / 100).toFixed(2), p.currency])}
        />
      </div>

      {problems.length === 0 ? (
        <Alert variant="success">Orders and payments match.</Alert>
      ) : (
        <Card className="divide-y divide-line">
          {problems.map((p) => (
            <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-sm">
              <div>
                <p className="font-semibold text-fg">{p.kind}</p>
                <p className="text-xs text-muted">Order {p.reference}</p>
              </div>
              <span className="font-bold text-gold tabular-nums">{formatMoney(p.amountCents, p.currency)}</span>
            </div>
          ))}
        </Card>
      )}
    </section>
  );
}
// ==========================================
// END OF FILE: frontend/src/components/ReconciliationPanel.tsx
// ==========================================