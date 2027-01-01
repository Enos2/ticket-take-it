
/*
 * PROJECT: Ticket Take It
 * PATH: frontend/src/pages/admin/AdminRefunds.tsx
 * STATUS: Administration refund operations redesign
 * PURPOSE: Provide a central financial workspace for outstanding refunds.
 * DETAILED EXPLANATION:
 * Preserves the existing refund queue, retry and resolution endpoints.
 * Retains provider-specific instructions, payment metadata and CSV export.
 * Shows refund age, customer details and outstanding currency totals.
 * Requires an administrator to confirm that manual money returns happened.
 * Uses the dedicated black, white and electric orange admin identity.
 */

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  CheckCircle2,
  Clock3,
  Mail,
  Phone,
  ShieldCheck,
} from "lucide-react";

import ExportCsvButton from "../../components/ExportCsvButton";
import Alert from "../../components/ui/Alert";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import EmptyState from "../../components/ui/EmptyState";
import { Field } from "../../components/ui/Field";
import { PageSpinner } from "../../components/ui/Spinner";

import {
  PROVIDER_LABEL,
  metaNumber,
  metaText,
  refundHowTo,
  refundReason,
} from "../../lib/admin";
import type {
  RefundAttempt,
  RefundQueueItem,
} from "../../lib/adminTypes";
import { api, errorMessage } from "../../lib/api";
import { formatDateTime, formatMoney } from "../../lib/format";
import { useAdminList } from "../../lib/useAdminList";
import { useNow } from "../../lib/useNow";
import { useTitle } from "../../lib/useTitle";

type Notice = {
  kind: "success" | "info" | "error";
  text: string;
};

const DAY_MS = 24 * 60 * 60 * 1000;

function Metric({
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
      <p className="mt-3 text-2xl font-black tabular-nums text-white">
        {value}
      </p>
      <p className="mt-1 text-xs text-white/40">{description}</p>
    </Card>
  );
}

export default function AdminRefunds() {
  useTitle("Refund operations");

  const queryClient = useQueryClient();
  const now = useNow();

  const [resolving, setResolving] = useState<RefundQueueItem | null>(null);
  const [note, setNote] = useState("");
  const [notice, setNotice] = useState<Notice | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  const { query, items, total } = useAdminList<RefundQueueItem>(
    "admin-refunds",
    "/admin/payments/needs-refund",
    {}
  );

  function refresh() {
    void queryClient.invalidateQueries({
      queryKey: ["admin-refunds"],
    });
    void queryClient.invalidateQueries({
      queryKey: ["admin-stats"],
    });
    void queryClient.invalidateQueries({
      queryKey: ["admin-orders"],
    });
  }

  const retry = useMutation({
    mutationFn: (item: RefundQueueItem) =>
      api.post<RefundAttempt>(
        `/admin/payments/${item.id}/retry-refund`
      ),
    onSuccess: (attempt) => {
      refresh();

      if (attempt.outcome === "refunded") {
        setNotice({
          kind: "success",
          text: `Refunded ${formatMoney(
            attempt.amountCents,
            attempt.currency
          )} through ${PROVIDER_LABEL[attempt.provider]}.`,
        });
      } else {
        setNotice({
          kind: "error",
          text: attempt.detail
            ? `The refund did not go through: ${attempt.detail}`
            : "The refund did not go through. It remains in the queue.",
        });
      }
    },
    onError: (err) => {
      setNotice({
        kind: "error",
        text: errorMessage(err),
      });
    },
  });

  const resolve = useMutation({
    mutationFn: (item: RefundQueueItem) =>
      api.post(
        `/admin/payments/${item.id}/resolve-refund`,
        note.trim() ? { note: note.trim() } : {}
      ),
    onSuccess: () => {
      refresh();
      setResolving(null);
      setNote("");
      setNotice({
        kind: "success",
        text: "Marked as returned. The payment has left the refund queue.",
      });
    },
    onError: (err) => {
      setResolving(null);
      setNotice({
        kind: "error",
        text: errorMessage(err),
      });
    },
  });

  const totals = new Map<string, number>();

  for (const item of items) {
    totals.set(
      item.currency,
      (totals.get(item.currency) ?? 0) + item.amountCents
    );
  }

  const overdueCount = items.filter((item) => {
    const age = now - new Date(item.createdAt).getTime();
    return age > 3 * DAY_MS;
  }).length;

  const totalLabels = [...totals].map(([currency, cents]) =>
    formatMoney(cents, currency)
  );

  return (
    <div className="space-y-8">
      <section className="border-b border-white/10 pb-7">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-[#FF5A1F]">
              <ShieldCheck className="size-4" aria-hidden="true" />
              Financial control
            </p>
            <h1 className="mt-3 text-3xl font-black tracking-tight text-white sm:text-4xl">
              Refund operations
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-white/45">
              Track money owed to customers, retry supported automatic
              refunds and record verified manual returns.
            </p>
          </div>

          <div className="rounded-lg border border-white/10 bg-black px-4 py-3">
            <p className="text-[10px] font-bold uppercase tracking-widest text-white/40">
              Queue status
            </p>
            <p className="mt-1 text-sm font-bold text-[#FF5A1F]">
              Oldest payments first
            </p>
          </div>
        </div>
      </section>

      {notice ? <Alert variant={notice.kind}>{notice.text}</Alert> : null}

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
          icon={<CheckCircle2 className="size-6" aria-hidden="true" />}
          title="No outstanding refunds"
          text="There are currently no payments waiting to be returned to customers."
        />
      ) : (
        <>
          <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            <Metric
              label="Outstanding payments"
              value={total.toLocaleString()}
              description="All matching refund records"
            />
            <Metric
              label="Loaded queue value"
              value={totalLabels.join(" · ") || "0"}
              description="Amounts grouped by currency"
            />
            <Metric
              label="Older than three days"
              value={overdueCount}
              description="Loaded payments requiring attention"
            />
          </section>

          <section className="space-y-4">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#FF5A1F]">
                Refund queue
              </p>
              <h2 className="mt-1 text-xl font-black text-white">
                Payments requiring action
              </h2>
              <p className="mt-1 text-sm text-white/45">
                These payments remain here until the money has actually been
                returned or the supported automatic refund succeeds.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-white/10 bg-black p-4">
              <p className="text-sm text-white/60">
                {total.toLocaleString()}{" "}
                {total === 1 ? "payment" : "payments"} waiting.
                {query.hasNextPage ? " Totals below cover loaded records only." : ""}
              </p>

              <ExportCsvButton
                fileName="refunds-owed.csv"
                headers={[
                  "Order",
                  "Paid",
                  "Customer",
                  "Email",
                  "Phone",
                  "Provider",
                  "Reference",
                  "Amount",
                  "Currency",
                ]}
                rows={items.map((item) => [
                  item.order.reference,
                  formatDateTime(item.createdAt),
                  item.order.user.fullName,
                  item.order.user.email,
                  item.order.user.phone ?? "",
                  PROVIDER_LABEL[item.provider],
                  item.providerRef ?? "",
                  (item.amountCents / 100).toFixed(2),
                  item.currency,
                ])}
              />
            </div>
          </section>

          <ul className="space-y-4">
            {items.map((item) => {
              const lastError = metaText(
                item.metadata,
                "lastRefundError"
              );
              const expected = metaNumber(
                item.metadata,
                "expectedCents"
              );
              const refundNote = metaText(
                item.metadata,
                "refundNote"
              );
              const phone = item.order.user.phone;

              const days = Math.max(
                0,
                Math.floor(
                  (now - new Date(item.createdAt).getTime()) / DAY_MS
                )
              );

              const overdue = days > 3;

              return (
                <li key={item.id}>
                  <Card className="overflow-hidden border border-white/10 bg-black p-0">
                    <div
                      className={`border-l-4 p-5 sm:p-6 ${
                        overdue
                          ? "border-[#FF5A1F]"
                          : "border-white/20"
                      }`}
                    >
                      <div className="flex flex-col gap-5 xl:flex-row xl:items-start xl:justify-between">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-2xl font-black tabular-nums text-white">
                              {formatMoney(
                                item.amountCents,
                                item.currency
                              )}
                            </h3>
                            <Badge tone="gold">
                              {PROVIDER_LABEL[item.provider]}
                            </Badge>
                            <Badge tone="brand">
                              {refundReason(item.metadata)}
                            </Badge>
                          </div>

                          <p className="mt-2 text-sm text-white/55">
                            Order {item.order.reference}
                          </p>
                          <p className="mt-1 text-xs text-white/40">
                            Paid {formatDateTime(item.createdAt)}
                            {item.providerRef
                              ? ` · Provider reference ${item.providerRef}`
                              : ""}
                          </p>

                          <div
                            className={`mt-3 inline-flex items-center gap-2 text-xs font-semibold ${
                              overdue
                                ? "text-[#FF5A1F]"
                                : "text-white/45"
                            }`}
                          >
                            {overdue ? (
                              <AlertTriangle
                                className="size-4"
                                aria-hidden="true"
                              />
                            ) : (
                              <Clock3
                                className="size-4"
                                aria-hidden="true"
                              />
                            )}
                            Waiting for {days}{" "}
                            {days === 1 ? "day" : "days"}
                          </div>
                        </div>

                        <div className="flex shrink-0 flex-wrap gap-2">
                          {item.provider === "PAYSTACK" ? (
                            <Button
                              size="sm"
                              loading={
                                retry.isPending &&
                                retry.variables?.id === item.id
                              }
                              disabled={
                                retry.isPending || resolve.isPending
                              }
                              onClick={() => {
                                setNotice(null);
                                retry.mutate(item);
                              }}
                            >
                              Retry automatic refund
                            </Button>
                          ) : null}

                          <Button
                            size="sm"
                            variant="secondary"
                            disabled={
                              retry.isPending || resolve.isPending
                            }
                            onClick={() => {
                              setNotice(null);
                              setNote("");
                              setResolving(item);
                            }}
                          >
                            Mark as returned
                          </Button>
                        </div>
                      </div>

                      <div className="mt-5 grid gap-4 border-t border-white/10 pt-5 lg:grid-cols-2">
                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/40">
                            Customer details
                          </p>

                          <p className="mt-2 font-semibold text-white">
                            {item.order.user.fullName}
                          </p>

                          <p className="mt-2 flex items-center gap-2 break-all text-sm text-white/60">
                            <Mail
                              className="size-4 shrink-0 text-[#FF5A1F]"
                              aria-hidden="true"
                            />
                            {item.order.user.email}
                          </p>

                          {phone ? (
                            <p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-white/60">
                              <Phone
                                className="size-4 shrink-0 text-[#FF5A1F]"
                                aria-hidden="true"
                              />
                              {phone}
                              <button
                                type="button"
                                className="font-semibold text-[#FF5A1F] underline-offset-4 hover:underline"
                                onClick={() => {
                                  navigator.clipboard
                                    .writeText(phone)
                                    .then(() => setCopied(item.id))
                                    .catch(() => setCopied(null));
                                }}
                              >
                                {copied === item.id
                                  ? "Copied"
                                  : "Copy number"}
                              </button>
                            </p>
                          ) : null}

                          {expected !== null ? (
                            <p className="mt-3 text-xs text-white/40">
                              Original order amount:{" "}
                              {formatMoney(expected, item.currency)}
                            </p>
                          ) : null}

                          {refundNote ? (
                            <p className="mt-2 text-xs text-white/40">
                              Refund note: {refundNote}
                            </p>
                          ) : null}
                        </div>

                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/40">
                            Processing information
                          </p>

                          <p className="mt-2 text-sm leading-6 text-white/60">
                            {refundHowTo(item.provider)}
                          </p>

                          {lastError ? (
                            <div className="mt-3">
                              <Alert>
                                Last automatic attempt failed: {lastError}
                              </Alert>
                            </div>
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
                Load more refunds
              </Button>
            </div>
          ) : null}
        </>
      )}

      <ConfirmDialog
        open={resolving !== null}
        title="Confirm that this payment was returned?"
        confirmLabel="Confirm money returned"
        loading={resolve.isPending}
        onConfirm={() => resolving && resolve.mutate(resolving)}
        onCancel={() => setResolving(null)}
      >
        <div className="space-y-3">
          <div className="rounded-lg border border-[#FF5A1F]/30 bg-[#FF5A1F]/6 p-3">
            <p className="text-sm font-semibold text-white">
              Only confirm after the customer has actually received the money.
            </p>
          </div>

          <p className="text-sm text-white/60">
            Confirm that{" "}
            {resolving
              ? formatMoney(
                  resolving.amountCents,
                  resolving.currency
                )
              : "the payment"}{" "}
            has been returned to{" "}
            {resolving?.order.user.fullName ?? "the customer"}.
            This removes the payment from the queue.
          </p>

          <Field
            label="Reference or note (optional)"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            maxLength={500}
            placeholder="For example: M-Pesa reversal receipt"
          />
        </div>
      </ConfirmDialog>
    </div>
  );
}

/*
 * END OF FILE: frontend/src/pages/admin/AdminRefunds.tsx
 */
