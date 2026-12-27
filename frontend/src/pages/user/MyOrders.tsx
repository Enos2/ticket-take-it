// ==========================================
// FILE: frontend/src/pages/user/MyOrders.tsx
// PURPOSE: Every order the signed-in person has placed, with status filters, search and CSV export.
// ==========================================
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { ChevronRight, Receipt } from "lucide-react";
import OrderStatusBadge from "../../components/OrderStatusBadge";
import Alert from "../../components/ui/Alert";
import Button from "../../components/ui/Button";
import Chips from "../../components/ui/Chips";
import EmptyState from "../../components/ui/EmptyState";
import SearchInput from "../../components/ui/SearchInput";
import { PageSpinner } from "../../components/ui/Spinner";
import { buttonClasses } from "../../components/ui/styles";
import { api, errorMessage } from "../../lib/api";
import { downloadCsv, toCsv } from "../../lib/csv";
import { formatDateTime, formatMoney } from "../../lib/format";
import { isResaleOrder, isUnpaid, orderTitle } from "../../lib/orders";
import { useTitle } from "../../lib/useTitle";
import type { Order } from "../../lib/types";

type Filter = "all" | "unpaid" | "paid" | "refunded";

const FILTERS: { label: string; value: Filter }[] = [
  { label: "All", value: "all" },
  { label: "To pay", value: "unpaid" },
  { label: "Paid", value: "paid" },
  { label: "Refunded", value: "refunded" },
];

function inFilter(order: Order, filter: Filter): boolean {
  if (filter === "unpaid") return isUnpaid(order.status);
  if (filter === "paid") return order.status === "PAID";
  if (filter === "refunded") return order.status === "REFUNDED";
  return true;
}

const ticketCount = (order: Order) => order.items.reduce((sum, item) => sum + item.quantity, 0);

function exportOrders(orders: Order[]) {
  const rows = orders.map((o) => [
    o.reference,
    orderTitle(o),
    formatDateTime(o.createdAt),
    o.status,
    isResaleOrder(o) ? 1 : ticketCount(o),
    o.currency,
    (o.totalCents / 100).toFixed(2),
  ]);
  downloadCsv("my-orders.csv", toCsv(["Reference", "Event", "Ordered", "Status", "Tickets", "Currency", "Total"], rows));
}

export default function MyOrders() {
  useTitle("My orders");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("all");

  const query = useQuery({
    queryKey: ["my-orders"],
    queryFn: () => api.get<Order[]>("/orders/my-orders"),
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

  const orders = query.data;

  if (orders.length === 0) {
    return (
      <EmptyState
        icon={<Receipt className="size-6" aria-hidden="true" />}
        title="No orders yet"
        text="When you buy tickets, your orders show up here."
        action={
          <Link to="/events" className={buttonClasses("primary")}>
            Browse events
          </Link>
        }
      />
    );
  }

  const term = search.trim().toLowerCase();
  const shown = orders.filter((o) => inFilter(o, filter) && `${orderTitle(o)} ${o.reference}`.toLowerCase().includes(term));

  return (
    <div className="space-y-4">
      <Chips label="Filter orders" options={FILTERS} value={filter} onChange={setFilter} />

      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-52 flex-1">
          <SearchInput label="Search orders" value={search} onChange={setSearch} placeholder="Event name or order reference" />
        </div>
        <Button variant="secondary" disabled={shown.length === 0} onClick={() => exportOrders(shown)}>
          Export CSV
        </Button>
      </div>

      {shown.length === 0 ? <p className="text-sm text-muted">No orders match. Try another filter or search.</p> : null}

      <ul className="space-y-3">
        {shown.map((order) => {
          const count = ticketCount(order);
          const what = isResaleOrder(order) ? "1 resold ticket" : `${count} ${count === 1 ? "ticket" : "tickets"}`;
          return (
            <li key={order.id}>
              <Link
                to={`/account/orders/${order.id}`}
                className="group flex items-center gap-4 rounded-2xl border border-line bg-panel p-5 transition-colors hover:border-gold/60"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="truncate font-semibold text-fg">{orderTitle(order)}</h2>
                    <OrderStatusBadge status={order.status} />
                  </div>
                  <p className="mt-1 text-sm text-muted">
                    {what} · {formatMoney(order.totalCents, order.currency)} · {formatDateTime(order.createdAt)}
                  </p>
                  <p className="mt-0.5 text-xs text-muted">Order {order.reference}</p>
                  {isUnpaid(order.status) ? <p className="mt-2 text-sm font-semibold text-gold">Complete payment</p> : null}
                </div>
                <ChevronRight className="size-5 shrink-0 text-muted transition-colors group-hover:text-gold" aria-hidden="true" />
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
// ==========================================
// END OF FILE: frontend/src/pages/user/MyOrders.tsx
// ==========================================