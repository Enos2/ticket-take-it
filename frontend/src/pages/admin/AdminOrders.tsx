
/*
 * PROJECT: Ticket Take It
 * PATH: frontend/src/pages/admin/AdminOrders.tsx
 * STATUS: Administration order oversight redesign
 * PURPOSE: Give administrators a searchable order investigation workspace.
 * DETAILED EXPLANATION:
 * Preserves order search, status filtering, CSV export and refund endpoint.
 * Retains existing order data contracts and customer notification workflow.
 * Keeps manual refunds linked to the central refund queue.
 * Uses the dedicated black, white and electric orange admin identity.
 */

import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  Receipt,
  Search,
  ShieldCheck,
} from "lucide-react";

import ExportCsvButton from "../../components/ExportCsvButton";
import OrderStatusBadge from "../../components/OrderStatusBadge";
import Alert from "../../components/ui/Alert";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import Chips from "../../components/ui/Chips";
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import EmptyState from "../../components/ui/EmptyState";
import { Field } from "../../components/ui/Field";
import { PageSpinner } from "../../components/ui/Spinner";
import SearchInput from "../../components/ui/SearchInput";

import { api, errorMessage } from "../../lib/api";
import type { AdminOrder, RefundOrderResult } from "../../lib/adminTypes";
import { formatDateTime, formatMoney } from "../../lib/format";
import { useAdminList } from "../../lib/useAdminList";
import { useDebouncedValue } from "../../lib/useDebounce";
import { useTitle } from "../../lib/useTitle";
import type { OrderStatus } from "../../lib/types";

type Filter = "" | OrderStatus;

const FILTERS: { label: string; value: Filter }[] = [
  { label: "All orders", value: "" },
  { label: "Paid", value: "PAID" },
  { label: "Awaiting payment", value: "PENDING" },
  { label: "Refunded", value: "REFUNDED" },
  { label: "Cancelled", value: "CANCELLED" },
  { label: "Expired", value: "EXPIRED" },
];

const eventTitles = (order: AdminOrder) =>
  [...new Set(order.items.map((item) => item.ticketType.event.title))].join(
    ", "
  );

const ticketCount = (order: AdminOrder) =>
  order.items.reduce((sum, item) => sum + item.quantity, 0);

function SummaryMetric({
  label,
  value,
  description,
}: {
  label: string;
  value: string | number;
  description: string;
}) {
  return (
    <Card className="border border-white/10 bg-black p-5">
      <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/40">
        {label}
      </p>
      <p className="mt-3 text-3xl font-black tabular-nums text-white">
        {value}
      </p>
      <p className="mt-1 text-xs text-white/40">{description}</p>
    </Card>
  );
}

export default function AdminOrders() {
  useTitle("Order administration");

  const queryClient = useQueryClient();

  const [filter, setFilter] = useState<Filter>("");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search.trim());

  const [refunding, setRefunding] = useState<AdminOrder | null>(null);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<RefundOrderResult | null>(null);

  const { query, items, total } = useAdminList<AdminOrder>(
    "admin-orders",
    "/admin/orders",
    { status: filter, q: debouncedSearch }
  );

  const paidCount = items.filter((order) => order.status === "PAID").length;
  const pendingCount = items.filter(
    (order) => order.status === "PENDING"
  ).length;

  const refund = useMutation({
    mutationFn: (order: AdminOrder) =>
      api.post<RefundOrderResult>(
        `/admin/orders/${order.id}/refund`,
        reason.trim() ? { reason: reason.trim() } : {}
      ),
    onSuccess: (data) => {
      void queryClient.invalidateQueries({
        queryKey: ["admin-orders"],
      });
      void queryClient.invalidateQueries({
        queryKey: ["admin-refunds"],
      });
      void queryClient.invalidateQueries({
        queryKey: ["admin-stats"],
      });

      setRefunding(null);
      setReason("");
      setError(null);
      setResult(data);
    },
    onError: (err) => {
      setRefunding(null);
      setResult(null);
      setError(errorMessage(err));
    },
  });

  return (
    <div className="space-y-8">
      <section className="border-b border-white/10 pb-7">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-[#FF5A1F]">
              <ShieldCheck className="size-4" aria-hidden="true" />
              Financial operations
            </p>
            <h1 className="mt-3 text-3xl font-black tracking-tight text-white sm:text-4xl">
              Order oversight
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-white/45">
              Investigate transactions, locate customer orders and manage
              order-level refund decisions.
            </p>
          </div>
          <div className="rounded-lg border border-white/10 bg-black px-4 py-3">
            <p className="text-[10px] font-bold uppercase tracking-widest text-white/40">
              Matching records
            </p>
            <p className="mt-1 text-2xl font-black tabular-nums text-white">
              {total.toLocaleString()}
            </p>
          </div>
        </div>
      </section>

      <section className="grid gap-3 sm:grid-cols-3">
        <SummaryMetric
          label="Loaded orders"
          value={items.length}
          description="Records in the current result set"
        />
        <SummaryMetric
          label="Paid orders"
          value={paidCount}
          description="Loaded paid orders"
        />
        <SummaryMetric
          label="Awaiting payment"
          value={pendingCount}
          description="Loaded pending orders"
        />
      </section>

      <section className="space-y-4">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#FF5A1F]">
            Order investigation
          </p>
          <h2 className="mt-1 text-xl font-black text-white">
            Search and filter
          </h2>
        </div>

        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
          <div className="max-w-xl">
            <SearchInput
              label="Order reference or customer email"
              value={search}
              onChange={setSearch}
              placeholder="Search order reference or buyer email"
            />
          </div>
          <div className="flex items-center gap-2 text-xs text-white/40">
            <Search className="size-4 text-[#FF5A1F]" aria-hidden="true" />
            Search updates as you type
          </div>
        </div>

        <Chips
          label="Filter orders"
          options={FILTERS}
          value={filter}
          onChange={setFilter}
        />
      </section>

      <div className="space-y-3 empty:hidden">
        {error ? <Alert>{error}</Alert> : null}

        {result ? (
          <Alert variant="success">
            <p className="font-semibold">
              Order {result.reference} refunded and its tickets cancelled.
            </p>
            {result.payments.length === 0 ? (
              <p className="mt-1">
                Nothing was charged for this order, so no money needs to be
                returned.
              </p>
            ) : result.manualRefundRequired ? (
              <p className="mt-1">
                The refund still requires manual handling. It is waiting in
                the{" "}
                <Link
                  to="/admin/refunds"
                  className="font-semibold text-[#FF5A1F] underline-offset-4 hover:underline"
                >
                  Refunds queue
                </Link>
                .
              </p>
            ) : (
              <p className="mt-1">
                The payment was returned automatically.
              </p>
            )}
          </Alert>
        ) : null}
      </div>

      {query.isPending ? (
        <PageSpinner />
      ) : query.isError ? (
        <div className="space-y-4">
          <Alert>{errorMessage(query.error)}</Alert>
          <Button
            variant="secondary"
            onClick={() => void query.refetch()}
          >
            Try again
          </Button>
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Receipt className="size-6" aria-hidden="true" />}
          title="No orders found"
          text={
            debouncedSearch || filter
              ? "Try another search term or status filter."
              : "Orders will appear here when customers make purchases."
          }
        />
      ) : (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-bold text-white">Order records</h2>
              <p className="mt-1 text-xs text-white/40">
                {total.toLocaleString()} matching orders
                {query.hasNextPage
                  ? ` · ${items.length} loaded; export includes loaded records only`
                  : ""}
              </p>
            </div>

            <ExportCsvButton
              fileName="orders.csv"
              headers={[
                "Reference",
                "Date",
                "Buyer",
                "Email",
                "Events",
                "Tickets",
                "Total",
                "Currency",
                "Status",
              ]}
              rows={items.map((order) => [
                order.reference,
                formatDateTime(order.createdAt),
                order.user.fullName,
                order.user.email,
                eventTitles(order),
                ticketCount(order),
                (order.totalCents / 100).toFixed(2),
                order.currency,
                order.status,
              ])}
            />
          </div>

          <ul className="space-y-3">
            {items.map((order) => {
              const quantity = ticketCount(order);

              return (
                <li key={order.id}>
                  <Card className="overflow-hidden border border-white/10 bg-black p-0">
                    <div className="p-5 sm:p-6">
                      <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-3">
                            <h3 className="text-lg font-black text-white">
                              {order.reference}
                            </h3>
                            <OrderStatusBadge status={order.status} />
                          </div>

                          <p className="mt-2 text-sm font-semibold text-white/75">
                            {eventTitles(order)}
                          </p>
                          <p className="mt-1 text-sm text-white/45">
                            {order.user.fullName} · {order.user.email}
                          </p>

                          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-white/40">
                            <span>
                              {quantity}{" "}
                              {quantity === 1 ? "ticket" : "tickets"}
                            </span>
                            <span>{formatDateTime(order.createdAt)}</span>
                          </div>
                        </div>

                        <div className="flex shrink-0 flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-4 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
                          <div>
                            <p className="text-[10px] font-bold uppercase tracking-widest text-white/40">
                              Order total
                            </p>
                            <p className="mt-1 text-xl font-black text-white">
                              {formatMoney(
                                order.totalCents,
                                order.currency
                              )}
                            </p>
                          </div>

                          {order.status === "PAID" ? (
                            <Button
                              size="sm"
                              variant="danger"
                              onClick={() => {
                                setResult(null);
                                setError(null);
                                setReason("");
                                setRefunding(order);
                              }}
                            >
                              Refund order
                            </Button>
                          ) : null}
                        </div>
                      </div>
                    </div>
                  </Card>
                </li>
              );
            })}
          </ul>

          {query.hasNextPage ? (
            <div className="flex justify-center pt-3">
              <Button
                variant="secondary"
                loading={query.isFetchingNextPage}
                onClick={() => void query.fetchNextPage()}
              >
                Load more orders
              </Button>
            </div>
          ) : null}
        </section>
      )}

      <ConfirmDialog
        open={refunding !== null}
        title={`Refund order ${refunding?.reference ?? ""}?`}
        confirmLabel="Refund order"
        danger
        loading={refund.isPending}
        onConfirm={() => refunding && refund.mutate(refunding)}
        onCancel={() => setRefunding(null)}
      >
        <div className="space-y-3">
          <div className="flex items-start gap-2 rounded-lg border border-[#FF5A1F]/30 bg-[#FF5A1F]/6 p-3">
            <AlertTriangle
              className="mt-0.5 size-4 shrink-0 text-[#FF5A1F]"
              aria-hidden="true"
            />
            <p className="text-sm text-white/75">
              This action cancels the tickets and emails the customer. It
              works only if none of the tickets have been used at the door.
            </p>
          </div>

          <p className="text-sm text-white/60">
            {refunding
              ? formatMoney(refunding.totalCents, refunding.currency)
              : ""}{" "}
            is returned automatically for supported Paystack payments.
            M-Pesa refunds requiring manual handling appear in the Refunds
            queue.
          </p>

          <Field
            label="Reason (optional)"
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            maxLength={500}
            placeholder="For example: customer requested a refund"
          />
        </div>
      </ConfirmDialog>
    </div>
  );
}

/*
 * END OF FILE: frontend/src/pages/admin/AdminOrders.tsx
 */
