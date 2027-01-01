/*
 * PROJECT: Ticket Take It
 * PATH: frontend/src/pages/user/MyOrders.tsx
 * STATUS: Complete customer order-history redesign
 * PURPOSE: Display, filter, search and export the signed-in customer's orders.
 * DETAILED EXPLANATION:
 * - Introduces a high-contrast black, white and electric-orange order interface.
 * - Preserves the existing order API and CSV export functionality.
 * - Retains unpaid, paid and refunded filters.
 * - Keeps order references, ticket quantities, totals and dates visible.
 * - Makes unpaid orders clearly actionable without changing payment logic.
 * - Preserves navigation to the existing order-detail route.
 */

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import {
  ArrowDownToLine,
  ArrowRight,
  ClipboardList,
  Search,
  ShoppingBag,
  Ticket,
} from "lucide-react";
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
  { label: "All orders", value: "all" },
  { label: "Awaiting payment", value: "unpaid" },
  { label: "Paid", value: "paid" },
  { label: "Refunded", value: "refunded" },
];

function inFilter(order: Order, filter: Filter): boolean {
  if (filter === "unpaid") return isUnpaid(order.status);
  if (filter === "paid") return order.status === "PAID";
  if (filter === "refunded") return order.status === "REFUNDED";
  return true;
}

const ticketCount = (order: Order) =>
  order.items.reduce((sum, item) => sum + item.quantity, 0);

function exportOrders(orders: Order[]) {
  const rows = orders.map((order) => [
    order.reference,
    orderTitle(order),
    formatDateTime(order.createdAt),
    order.status,
    isResaleOrder(order) ? 1 : ticketCount(order),
    order.currency,
    (order.totalCents / 100).toFixed(2),
  ]);

  downloadCsv(
    "my-orders.csv",
    toCsv(
      ["Reference", "Event", "Ordered", "Status", "Tickets", "Currency", "Total"],
      rows,
    ),
  );
}

function SummaryTile({
  label,
  value,
  detail,
  accent = false,
}: {
  label: string;
  value: string;
  detail: string;
  accent?: boolean;
}) {
  return (
    <div className="min-w-0 rounded-2xl border border-white/10 bg-white/[0.035] p-4 sm:p-5">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-white/45">
        {label}
      </p>
      <p
        className={`mt-3 text-2xl font-black tracking-tight sm:text-3xl ${
          accent ? "text-[#FF5A1F]" : "text-white"
        }`}
      >
        {value}
      </p>
      <p className="mt-1 text-xs text-white/45">{detail}</p>
    </div>
  );
}

export default function MyOrders() {
  useTitle("My orders");

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("all");

  const query = useQuery({
    queryKey: ["my-orders"],
    queryFn: () => api.get<Order[]>("/orders/my-orders"),
  });

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const orders = query.data ?? [];

  const summary = useMemo(() => {
    return {
      total: orders.length,
      unpaid: orders.filter((order) => isUnpaid(order.status)).length,
      paid: orders.filter((order) => order.status === "PAID").length,
      refunded: orders.filter((order) => order.status === "REFUNDED").length,
    };
  }, [orders]);

  const shown = useMemo(() => {
    const term = search.trim().toLowerCase();

    return orders.filter((order) => {
      const matchesFilter = inFilter(order, filter);
      const matchesSearch = `${orderTitle(order)} ${order.reference}`
        .toLowerCase()
        .includes(term);

      return matchesFilter && matchesSearch;
    });
  }, [orders, filter, search]);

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

  if (orders.length === 0) {
    return (
      <div className="space-y-6">
        <div className="rounded-3xl border border-white/10 bg-[#080808] p-6 sm:p-9">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#FF5A1F]">
            Your activity
          </p>
          <h2 className="mt-3 text-3xl font-black tracking-tight text-white sm:text-4xl">
            Your orders,
            <br />
            all in one place.
          </h2>
          <p className="mt-3 max-w-lg text-sm leading-6 text-white/55">
            Every ticket purchase will be recorded here, with its payment
            status, order reference and receipt.
          </p>
        </div>

        <EmptyState
          icon={<ShoppingBag className="size-6" aria-hidden="true" />}
          title="No orders yet"
          text="When you buy tickets, your orders will appear here."
          action={
            <Link to="/events" className={buttonClasses("primary")}>
              Explore events
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-7">
      <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-[#080808] p-6 sm:p-8">
        <div className="pointer-events-none absolute -right-12 -top-16 size-64 rounded-full border border-[#FF5A1F]/15" />
        <div className="pointer-events-none absolute -right-2 -top-6 size-44 rounded-full border border-[#FF5A1F]/10" />

        <div className="relative">
          <div className="flex items-center gap-2 text-[#FF5A1F]">
            <ClipboardList className="size-4" aria-hidden="true" />
            <p className="text-xs font-bold uppercase tracking-[0.2em]">
              Customer account
            </p>
          </div>

          <div className="mt-5 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div>
              <h2 className="text-3xl font-black tracking-tight text-white sm:text-4xl">
                Order history
              </h2>
              <p className="mt-2 max-w-xl text-sm leading-6 text-white/55">
                Track your purchases, check payment status and retrieve your
                order details whenever you need them.
              </p>
            </div>

            <Button
              variant="secondary"
              disabled={shown.length === 0}
              onClick={() => exportOrders(shown)}
            >
              <span className="inline-flex items-center gap-2">
                <ArrowDownToLine className="size-4" aria-hidden="true" />
                Export CSV
              </span>
            </Button>
          </div>
        </div>
      </section>

      <section
        aria-label="Order summary"
        className="grid grid-cols-2 gap-3 lg:grid-cols-4"
      >
        <SummaryTile
          label="All orders"
          value={String(summary.total)}
          detail="Purchases recorded"
        />
        <SummaryTile
          label="Awaiting payment"
          value={String(summary.unpaid)}
          detail="Payment still required"
          accent={summary.unpaid > 0}
        />
        <SummaryTile
          label="Paid"
          value={String(summary.paid)}
          detail="Successfully paid orders"
        />
        <SummaryTile
          label="Refunded"
          value={String(summary.refunded)}
          detail="Orders marked refunded"
        />
      </section>

      <section className="space-y-4">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <h3 className="text-lg font-bold text-white">Your purchases</h3>
            <p className="mt-1 text-sm text-white/45">
              Select an order to see its full details.
            </p>
          </div>
          <p className="text-xs font-semibold uppercase tracking-wider text-white/40">
            {shown.length} {shown.length === 1 ? "order" : "orders"} shown
          </p>
        </div>

        <Chips
          label="Filter orders"
          options={FILTERS}
          value={filter}
          onChange={setFilter}
        />

        <div className="rounded-2xl border border-white/10 bg-[#080808] p-3 sm:p-4">
          <div className="min-w-0">
            <SearchInput
              label="Search orders"
              value={search}
              onChange={setSearch}
              placeholder="Event name or order reference"
            />
          </div>
        </div>

        {shown.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/15 bg-white/2 px-5 py-12 text-center">
            <Search
              className="mx-auto size-7 text-white/35"
              aria-hidden="true"
            />
            <h3 className="mt-4 font-bold text-white">No matching orders</h3>
            <p className="mt-1 text-sm text-white/45">
              Try a different search term or order filter.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setFilter("all");
              }}
              className="mt-4 text-sm font-bold text-[#FF5A1F] underline underline-offset-4"
            >
              Clear filters
            </button>
          </div>
        ) : (
          <ul className="space-y-3">
            {shown.map((order) => {
              const count = ticketCount(order);
              const resale = isResaleOrder(order);
              const what = resale
                ? "1 resold ticket"
                : `${count} ${count === 1 ? "ticket" : "tickets"}`;

              return (
                <li key={order.id}>
                  <Link
                    to={`/account/orders/${order.id}`}
                    className="group block rounded-2xl border border-white/10 bg-[#080808] p-4 transition-colors hover:border-[#FF5A1F]/60 sm:p-5"
                  >
                    <div className="flex items-start gap-3 sm:gap-4">
                      <div className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-[#FF5A1F]/25 bg-[#FF5A1F]/10 text-[#FF5A1F]">
                        {resale ? (
                          <Ticket className="size-5" aria-hidden="true" />
                        ) : (
                          <ShoppingBag className="size-5" aria-hidden="true" />
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="min-w-0 flex-1 truncate font-bold text-white">
                            {orderTitle(order)}
                          </h4>
                          <OrderStatusBadge status={order.status} />
                        </div>

                        <p className="mt-2 text-sm text-white/55">
                          {what} <span className="px-1 text-white/25">/</span>{" "}
                          {formatDateTime(order.createdAt)}
                        </p>

                        <p className="mt-1 break-all text-xs text-white/35">
                          Reference: {order.reference}
                        </p>

                        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3">
                          <div>
                            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/35">
                              Order total
                            </p>
                            <p className="mt-1 text-lg font-black text-white">
                              {formatMoney(order.totalCents, order.currency)}
                            </p>
                          </div>

                          {isUnpaid(order.status) ? (
                            <span className="inline-flex items-center gap-2 rounded-full bg-[#FF5A1F] px-3 py-2 text-xs font-extrabold text-black">
                              Complete payment
                              <ArrowRight className="size-3.5" aria-hidden="true" />
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-2 text-xs font-bold text-white/55 transition-colors group-hover:text-[#FF5A1F]">
                              View order
                              <ArrowRight className="size-4" aria-hidden="true" />
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}

/*
 * END OF FILE: frontend/src/pages/user/MyOrders.tsx
 */