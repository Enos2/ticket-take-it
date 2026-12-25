// ==========================================
// FILE: frontend/src/pages/seller/EventWaitlist.tsx
// PURPOSE: See how many people are waiting for tickets to a sold-out event, in what order, and export the list.
// ==========================================
import { useQuery } from "@tanstack/react-query";
import { BellRing } from "lucide-react";
import Alert from "../../components/ui/Alert";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import EmptyState from "../../components/ui/EmptyState";
import { PageSpinner } from "../../components/ui/Spinner";
import { api, errorMessage } from "../../lib/api";
import { downloadCsv, toCsv } from "../../lib/csv";
import { formatDateTime } from "../../lib/format";
import { useManagedEvent } from "../../lib/useManagedEvent";
import { useTitle } from "../../lib/useTitle";
import type { WaitlistOverview } from "../../lib/waitlist";

export default function EventWaitlist() {
  const { event } = useManagedEvent();
  useTitle(`${event.title} · Waitlist`);

  const query = useQuery({
    queryKey: ["seller-waitlist", event.id],
    queryFn: () => api.get<WaitlistOverview>(`/events/${event.id}/waitlist`),
    refetchInterval: 60_000,
  });

  if (query.isPending) return <PageSpinner />;

  if (query.isError) {
    return (
      <div className="space-y-4">
        <Alert>{errorMessage(query.error)}</Alert>
        <Button variant="secondary" onClick={() => void query.refetch()}>
          Try again
        </Button>
      </div>
    );
  }

  const { people, tickets, entries } = query.data;

  function exportList() {
    const rows = entries.map((e, index) => [index + 1, e.name, e.quantity, formatDateTime(e.joinedAt), e.status === "NOTIFIED" ? "Told tickets are back" : "Waiting"]);
    downloadCsv(`${event.slug}-waitlist.csv`, toCsv(["Position", "Name", "Tickets", "Joined", "Status"], rows));
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="max-w-2xl">
          <h3 className="text-lg font-bold text-fg">Waitlist</h3>
          <p className="text-sm text-muted">
            When your event is sold out, fans can join a waitlist. If tickets come back (an unpaid order expires, or you add stock), people are emailed in the order
            they joined. Demand here is a good sign that you could add tickets or raise your capacity.
          </p>
        </div>
        <Button variant="secondary" disabled={entries.length === 0} onClick={exportList}>
          Export CSV
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card className="p-5">
          <p className="text-xs tracking-wide text-muted uppercase">People waiting</p>
          <p className="mt-1 text-3xl font-extrabold text-fg tabular-nums">{people}</p>
        </Card>
        <Card className="p-5">
          <p className="text-xs tracking-wide text-muted uppercase">Tickets wanted</p>
          <p className="mt-1 text-3xl font-extrabold text-fg tabular-nums">{tickets}</p>
        </Card>
      </div>

      {entries.length === 0 ? (
        <EmptyState
          icon={<BellRing className="size-6" aria-hidden="true" />}
          title="Nobody is waiting"
          text="People appear here when they join the waitlist of a sold-out event."
        />
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full min-w-120 text-left text-sm">
            <thead>
              <tr className="border-b border-line text-xs tracking-wide text-muted uppercase">
                <th className="px-5 py-3 font-semibold">#</th>
                <th className="px-5 py-3 font-semibold">Name</th>
                <th className="px-5 py-3 text-right font-semibold">Tickets</th>
                <th className="px-5 py-3 font-semibold">Joined</th>
                <th className="px-5 py-3 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((e, index) => (
                <tr key={e.id} className="border-b border-line last:border-0">
                  <td className="px-5 py-3 text-muted tabular-nums">{index + 1}</td>
                  <td className="px-5 py-3 font-medium text-fg">{e.name}</td>
                  <td className="px-5 py-3 text-right tabular-nums text-muted">{e.quantity}</td>
                  <td className="px-5 py-3 text-muted">{formatDateTime(e.joinedAt)}</td>
                  <td className="px-5 py-3">
                    {e.status === "NOTIFIED" ? <Badge tone="gold">Told tickets are back</Badge> : <Badge>Waiting</Badge>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}
// ==========================================
// END OF FILE: frontend/src/pages/seller/EventWaitlist.tsx
// ==========================================