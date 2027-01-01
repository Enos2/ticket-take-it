
/*
 * PROJECT: Ticket Take It
 * PATH: frontend/src/pages/seller/SellerOrders.tsx
 * STATUS: Seller sales workspace redesign - build correction
 * PURPOSE: Present seller orders as a clear business operations workspace.
 * DETAILED EXPLANATION:
 * Preserves the existing /sellers/orders endpoint, pagination, order filters,
 * search, currency-specific paid totals and CSV export.
 * Separates sales performance information from the customer account experience.
 */

import { useState } from "react";
import { Download, Receipt, ShoppingBag, Ticket, Wallet } from "lucide-react";
import OrderStatusBadge from "../../components/OrderStatusBadge";
import Alert from "../../components/ui/Alert";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import Chips from "../../components/ui/Chips";
import EmptyState from "../../components/ui/EmptyState";
import SearchInput from "../../components/ui/SearchInput";
import { PageSpinner } from "../../components/ui/Spinner";
import { errorMessage } from "../../lib/api";
import { downloadCsv, toCsv } from "../../lib/csv";
import { formatDateTime, formatMoney } from "../../lib/format";
import { ORDER_STATUS_LABEL } from "../../lib/orders";
import { useAdminList } from "../../lib/useAdminList";
import { useTitle } from "../../lib/useTitle";
import type { OrderStatus } from "../../lib/types";

interface SellerOrderItem {
  id: string;
  quantity: number;
  subtotalCents: number;
  order: { reference: string; status: OrderStatus; createdAt: string; paidAt: string | null };
  ticketType: { name: string; currency: string; event: { title: string; slug: string } };
}

type Filter = "" | OrderStatus;

const FILTERS: { label: string; value: Filter }[] = [
  { label: "All orders", value: "" },
  { label: "Paid", value: "PAID" },
  { label: "Awaiting payment", value: "PENDING" },
  { label: "Refunded", value: "REFUNDED" },
  { label: "Cancelled", value: "CANCELLED" },
  { label: "Expired", value: "EXPIRED" },
];

function Metric({
  label,
  value,
  description,
  icon: Icon,
}: {
  label: string;
  value: string | number;
  description: string;
  icon: typeof Wallet;
}) {
  return (
    <Card className="border border-white/10 bg-black p-5">
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs font-semibold uppercase tracking-widest text-white/50">{label}</span>
        <Icon className="size-5 text-[#FF5A1F]" aria-hidden="true" />
      </div>
      <p className="mt-4 text-3xl font-black tracking-tight text-white tabular-nums">{value}</p>
      <p className="mt-1 text-xs text-white/45">{description}</p>
    </Card>
  );
}

export default function SellerOrders() {
  useTitle("Sales and orders");

  const [filter, setFilter] = useState<Filter>("PAID");
  const [search, setSearch] = useState("");

  const { query, items, total } = useAdminList<SellerOrderItem>(
    "seller-orders",
    "/sellers/orders",
    { status: filter },
    25
  );

  const term = search.trim().toLowerCase();

  const shown = term
    ? items.filter((item) =>
        `${item.order.reference} ${item.ticketType.event.title} ${item.ticketType.name}`
          .toLowerCase()
          .includes(term)
      )
    : items;

  const paid = new Map<string, number>();

  for (const item of shown) {
    if (item.order.status === "PAID") {
      paid.set(
        item.ticketType.currency,
        (paid.get(item.ticketType.currency) ?? 0) + item.subtotalCents
      );
    }
  }

  const ticketsShown = shown.reduce((sum, item) => sum + item.quantity, 0);
  const paidLines = shown.filter((item) => item.order.status === "PAID").length;

  function download() {
    const csv = toCsv(
      ["Date", "Order", "Event", "Ticket", "Quantity", "Amount", "Currency", "Status"],
      shown.map((item) => [
        formatDateTime(item.order.createdAt),
        item.order.reference,
        item.ticketType.event.title,
        item.ticketType.name,
        item.quantity,
        (item.subtotalCents / 100).toFixed(2),
        item.ticketType.currency,
        ORDER_STATUS_LABEL[item.order.status],
      ])
    );

    downloadCsv("sales.csv", csv);
  }

  return (
    <div className="space-y-8">
      <section className="border-b border-white/10 pb-7">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.24em] text-[#FF5A1F]">
              Organiser workspace / Finance
            </p>
            <h1 className="mt-3 text-3xl font-black tracking-tight text-white sm:text-4xl">
              Sales and orders
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-white/55">
              Monitor ticket transactions across your events and export your sales records.
            </p>
          </div>

          <Button
            variant="secondary"
            icon={<Download className="size-4" aria-hidden="true" />}
            disabled={shown.length === 0}
            onClick={download}
          >
            Export sales
          </Button>
        </div>
      </section>

      {query.isPending ? (
        <PageSpinner />
      ) : query.isError ? (
        <div className="space-y-4">
          <Alert>{errorMessage(query.error)}</Alert>
          <Button variant="secondary" onClick={() => void query.refetch()}>
            Try again
          </Button>
        </div>
      ) : (
        <>
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <Metric
              label="Loaded order lines"
              value={shown.length}
              description={`${total} matching records in total`}
              icon={ShoppingBag}
            />
            <Metric
              label="Tickets represented"
              value={ticketsShown}
              description="Across the currently loaded records"
              icon={Ticket}
            />
            <Metric
              label="Paid order lines"
              value={paidLines}
              description="Only successfully paid orders"
              icon={Receipt}
            />
          </section>

          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-white">Transaction register</h2>
                <p className="mt-1 text-xs text-white/45">
                  Filter and locate individual ticket sales.
                </p>
              </div>
              <div className="flex items-center gap-2 text-xs text-white/50">
                <Wallet className="size-4 text-[#FF5A1F]" aria-hidden="true" />
                Paid totals
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Chips label="Filter orders" options={FILTERS} value={filter} onChange={setFilter} />
            </div>

            <div className="max-w-lg">
              <SearchInput
                label="Search sales"
                value={search}
                onChange={setSearch}
                placeholder="Order reference, event or ticket type"
              />
            </div>

            <Card className="border border-white/10 bg-black p-4 sm:p-5">
              <p className="text-xs font-bold uppercase tracking-widest text-white/45">
                Paid value in the loaded results
              </p>
              {paid.size === 0 ? (
                <p className="mt-3 text-sm text-white/55">No paid sales in this selection.</p>
              ) : (
                <div className="mt-3 flex flex-wrap gap-3">
                  {[...paid].map(([currency, cents]) => (
                    <div
                      key={currency}
                      className="border-l-2 border-[#FF5A1F] pl-3"
                    >
                      <p className="text-xl font-black text-white tabular-nums">
                        {formatMoney(cents, currency)}
                      </p>
                      <p className="mt-1 text-xs text-white/45">{currency}</p>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </section>

          {shown.length === 0 ? (
            <EmptyState
              icon={<Receipt className="size-6" aria-hidden="true" />}
              title="No matching sales"
              text="Try another status filter or search term."
            />
          ) : (
            <>
              <div className="overflow-hidden rounded-xl border border-white/10 bg-black">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-5 py-4">
                  <h2 className="font-bold text-white">Sales register</h2>
                  <span className="text-xs text-white/45">
                    {shown.length} displayed
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full min-w-180 text-left text-sm">
                    <thead className="bg-white/4">
                      <tr className="border-b border-white/10 text-[11px] uppercase tracking-wider text-white/45">
                        <th className="px-5 py-4 font-semibold">Transaction</th>
                        <th className="px-5 py-4 font-semibold">Event</th>
                        <th className="px-5 py-4 font-semibold">Ticket</th>
                        <th className="px-5 py-4 text-right font-semibold">Quantity</th>
                        <th className="px-5 py-4 text-right font-semibold">Amount</th>
                        <th className="px-5 py-4 font-semibold">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {shown.map((item) => (
                        <tr
                          key={item.id}
                          className="border-b border-white/10 last:border-0 hover:bg-white/[0.035]"
                        >
                          <td className="px-5 py-4">
                            <p className="font-semibold text-white">
                              {item.order.reference}
                            </p>
                            <p className="mt-1 text-xs text-white/45">
                              {formatDateTime(item.order.createdAt)}
                            </p>
                          </td>
                          <td className="px-5 py-4 font-medium text-white/85">
                            {item.ticketType.event.title}
                          </td>
                          <td className="px-5 py-4 text-white/55">
                            {item.ticketType.name}
                          </td>
                          <td className="px-5 py-4 text-right tabular-nums text-white">
                            {item.quantity}
                          </td>
                          <td className="px-5 py-4 text-right font-bold tabular-nums text-white">
                            {item.subtotalCents === 0
                              ? "Free"
                              : formatMoney(item.subtotalCents, item.ticketType.currency)}
                          </td>
                          <td className="px-5 py-4">
                            <OrderStatusBadge status={item.order.status} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {query.hasNextPage ? (
                <div className="flex justify-center">
                  <Button
                    variant="secondary"
                    loading={query.isFetchingNextPage}
                    onClick={() => void query.fetchNextPage()}
                  >
                    Load more orders
                  </Button>
                </div>
              ) : null}

              {query.hasNextPage ? (
                <p className="text-center text-xs text-white/40">
                  Search, totals and CSV export cover the loaded records only. Load all pages for a complete export.
                </p>
              ) : null}
            </>
          )}
        </>
      )}
    </div>
  );
}

/*
 * END OF FILE: frontend/src/pages/seller/SellerOrders.tsx
 */
