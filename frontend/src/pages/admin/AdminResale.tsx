
/*
 * PROJECT: Ticket Take It
 * PATH: frontend/src/pages/admin/AdminResale.tsx
 * STATUS: Dedicated resale settlement workspace
 * PURPOSE: Track money owed to customers after successful ticket resales.
 * DETAILED EXPLANATION:
 * - Preserves the existing resale settlement endpoint and response contract.
 * - Keeps manual payment recording after an actual transfer.
 * - Retains currency-aware totals, CSV export and receipt references.
 * - Keeps the confirmation safeguard before marking a resale as paid.
 * - Uses the dedicated black, white and electric orange admin identity.
 */

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CheckCircle2,
  ClipboardCopy,
  ShieldCheck,
  Store,
  Wallet,
} from "lucide-react";

import ExportCsvButton from "../../components/ExportCsvButton";
import Alert from "../../components/ui/Alert";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import EmptyState from "../../components/ui/EmptyState";
import { PageSpinner } from "../../components/ui/Spinner";

import { api, errorMessage } from "../../lib/api";
import { formatDateTime, formatMoney } from "../../lib/format";
import { useTitle } from "../../lib/useTitle";
import type { OwedProceeds } from "../../lib/resale";

export default function AdminResale() {
  useTitle("Resale payouts");

  const queryClient = useQueryClient();

  const [references, setReferences] = useState<Record<string, string>>({});
  const [confirming, setConfirming] = useState<OwedProceeds | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const query = useQuery({
    queryKey: ["admin-resale-owed"],
    queryFn: () => api.get<OwedProceeds[]>("/resale/admin/owed"),
  });

  const markPaid = useMutation({
    mutationFn: ({
      id,
      reference,
    }: {
      id: string;
      reference: string;
    }) =>
      api.post(`/resale/admin/listings/${id}/paid`, {
        reference: reference.trim() || undefined,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ["admin-resale-owed"],
      });
      setConfirming(null);
      setError(null);
      setNotice("The resale payment has been marked as paid.");
    },
    onError: (err) => {
      void queryClient.invalidateQueries({
        queryKey: ["admin-resale-owed"],
      });
      setConfirming(null);
      setNotice(null);
      setError(errorMessage(err));
    },
  });

  if (query.isPending) return <PageSpinner />;

  if (query.isError) {
    return (
      <div className="space-y-4">
        <Alert>{errorMessage(query.error)}</Alert>
        <Button
          variant="secondary"
          onClick={() => void query.refetch()}
        >
          Try again
        </Button>
      </div>
    );
  }

  const owed = query.data;
  const amountOf = (item: OwedProceeds) =>
    item.netCents ?? item.priceCents;

  const totals = new Map<string, number>();

  for (const item of owed) {
    totals.set(
      item.currency,
      (totals.get(item.currency) ?? 0) + amountOf(item),
    );
  }

  const totalLabels = [...totals].map(([currency, cents]) =>
    formatMoney(cents, currency),
  );

  return (
    <div className="space-y-7">
      <section className="rounded-2xl border border-white/10 bg-black p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2 text-[#FF5A1F]">
              <ShieldCheck className="size-4" aria-hidden="true" />
              <span className="text-[10px] font-black uppercase tracking-[0.2em]">
                Secondary ticket market
              </span>
            </div>

            <h2 className="mt-3 text-2xl font-black tracking-tight text-white sm:text-3xl">
              Resale settlements
            </h2>

            <p className="mt-2 text-sm leading-6 text-white/50">
              Track proceeds owed to customers after their tickets
              have been resold. Record settlement only after the
              recipient has actually received the money.
            </p>
          </div>

          <div className="rounded-xl border border-white/10 bg-white/3 px-4 py-3">
            <p className="text-[10px] font-bold uppercase tracking-widest text-white/40">
              Outstanding listings
            </p>
            <p className="mt-1 text-2xl font-black tabular-nums text-white">
              {owed.length}
            </p>
          </div>
        </div>
      </section>

      {notice ? <Alert variant="success">{notice}</Alert> : null}
      {error ? <Alert>{error}</Alert> : null}

      <section className="grid gap-3 sm:grid-cols-2">
        <Card className="border-white/10 bg-white/3 p-5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-white/45">
            <Wallet className="size-4 text-[#FF5A1F]" aria-hidden="true" />
            Customers awaiting settlement
          </div>
          <p className="mt-3 text-3xl font-black tabular-nums text-white">
            {owed.length}
          </p>
          <p className="mt-1 text-xs text-white/40">
            Resale listings awaiting payment confirmation
          </p>
        </Card>

        <Card className="border-white/10 bg-white/3 p-5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-white/45">
            <Store className="size-4 text-[#FF5A1F]" aria-hidden="true" />
            Outstanding value
          </div>
          <p className="mt-3 text-xl font-black tabular-nums text-white">
            {totalLabels.join(" · ") || "0"}
          </p>
          <p className="mt-1 text-xs text-white/40">
            Amounts grouped by currency
          </p>
        </Card>
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#FF5A1F]">
              Settlement queue
            </p>
            <h3 className="mt-1 text-xl font-black text-white">
              Money owed to resellers
            </h3>
            <p className="mt-1 text-sm text-white/45">
              Send the seller's share to the displayed payout number,
              then record the settlement below.
            </p>
          </div>

          <ExportCsvButton
            fileName="resale-payouts.csv"
            headers={[
              "Name",
              "Email",
              "M-Pesa",
              "Event",
              "Ticket",
              "Amount",
              "Currency",
              "Sold",
            ]}
            rows={owed.map((item) => [
              item.seller.fullName,
              item.seller.email,
              item.payoutPhone ?? "",
              item.ticket.event.title,
              item.ticket.ticketType.name,
              (amountOf(item) / 100).toFixed(2),
              item.currency,
              item.soldAt ? formatDateTime(item.soldAt) : "",
            ])}
          />
        </div>

        {owed.length === 0 ? (
          <Card className="border-white/10 bg-white/2 p-8">
            <EmptyState
              icon={
                <CheckCircle2 className="size-6" aria-hidden="true" />
              }
              title="No resale money waiting"
              text="When a resold ticket is paid for, the seller's share will appear here."
            />
          </Card>
        ) : (
          <ul className="space-y-3">
            {owed.map((item) => (
              <li key={item.id}>
                <Card className="overflow-hidden border-white/10 bg-white/2 p-0">
                  <div className="border-l-4 border-[#FF5A1F] p-5 sm:p-6">
                    <div className="flex flex-col gap-5 xl:flex-row xl:items-start xl:justify-between">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge tone="brand">Awaiting settlement</Badge>
                          {item.soldAt ? (
                            <Badge tone="neutral">
                              Sold {formatDateTime(item.soldAt)}
                            </Badge>
                          ) : null}
                        </div>

                        <h4 className="mt-3 text-lg font-black text-white">
                          {item.seller.fullName}
                        </h4>
                        <p className="mt-1 break-all text-sm text-white/45">
                          {item.seller.email}
                        </p>

                        <div className="mt-4 border-t border-white/10 pt-4">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-white/35">
                            Resold ticket
                          </p>
                          <p className="mt-1 font-semibold text-white">
                            {item.ticket.event.title}
                          </p>
                          <p className="mt-1 text-sm text-white/50">
                            {item.ticket.ticketType.name}
                          </p>
                        </div>
                      </div>

                      <div className="rounded-xl border border-white/10 bg-black p-4 xl:min-w-57.5">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-white/40">
                          Amount owed
                        </p>
                        <p className="mt-2 text-2xl font-black tabular-nums text-[#FF5A1F]">
                          {formatMoney(amountOf(item), item.currency)}
                        </p>
                        <div className="mt-3 space-y-1 border-t border-white/10 pt-3 text-xs text-white/45">
                          <p>
                            Sale price:{" "}
                            {formatMoney(item.priceCents, item.currency)}
                          </p>
                          <p>
                            Commission:{" "}
                            {formatMoney(item.feeCents ?? 0, item.currency)}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="mt-5 grid gap-4 border-t border-white/10 pt-5 md:grid-cols-2">
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-white/40">
                          Payout destination
                        </p>

                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          <p className="font-semibold text-white">
                            M-Pesa {item.payoutPhone ?? "number not provided"}
                          </p>

                          {item.payoutPhone ? (
                            <button
                              type="button"
                              className="inline-flex items-center gap-1 text-xs font-semibold text-[#FF5A1F] hover:underline"
                              onClick={() => {
                                navigator.clipboard
                                  .writeText(item.payoutPhone ?? "")
                                  .then(() => setCopied(item.id))
                                  .catch(() => setCopied(null));
                              }}
                            >
                              <ClipboardCopy
                                className="size-3.5"
                                aria-hidden="true"
                              />
                              {copied === item.id ? "Copied" : "Copy"}
                            </button>
                          ) : null}
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor={`resale-reference-${item.id}`}
                          className="text-[10px] font-bold uppercase tracking-wider text-white/40"
                        >
                          Payment reference
                        </label>
                        <input
                          id={`resale-reference-${item.id}`}
                          type="text"
                          value={references[item.id] ?? ""}
                          onChange={(event) =>
                            setReferences((previous) => ({
                              ...previous,
                              [item.id]: event.target.value,
                            }))
                          }
                          placeholder="M-Pesa receipt (optional)"
                          maxLength={100}
                          className="mt-2 w-full rounded-lg border border-white/15 bg-black px-3 py-2.5 text-sm text-white placeholder:text-white/30 focus:border-[#FF5A1F] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
                      <p className="text-xs text-white/40">
                        Confirm only after the transfer has succeeded.
                      </p>
                      <Button
                        size="sm"
                        disabled={markPaid.isPending}
                        onClick={() => {
                          setError(null);
                          setNotice(null);
                          setConfirming(item);
                        }}
                      >
                        Mark as paid
                      </Button>
                    </div>
                  </div>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </section>

      <ConfirmDialog
        open={confirming !== null}
        title="Confirm resale settlement"
        confirmLabel="Yes, mark as paid"
        loading={markPaid.isPending}
        onConfirm={() =>
          confirming &&
          markPaid.mutate({
            id: confirming.id,
            reference: references[confirming.id] ?? "",
          })
        }
        onCancel={() => setConfirming(null)}
      >
        {confirming ? (
          <div className="space-y-3">
            <Alert variant="info">
              Confirm only after the recipient has actually received
              the money.
            </Alert>
            <p className="text-sm leading-6 text-white/65">
              You are recording a payment of{" "}
              <strong className="text-white">
                {formatMoney(
                  amountOf(confirming),
                  confirming.currency,
                )}
              </strong>{" "}
              to {confirming.seller.fullName} at{" "}
              {confirming.payoutPhone ?? "the saved payout destination"}.
            </p>
            <p className="text-xs text-white/40">
              Reference:{" "}
              {references[confirming.id]?.trim() || "Not provided"}
            </p>
          </div>
        ) : null}
      </ConfirmDialog>
    </div>
  );
}

/*
 * END OF FILE: frontend/src/pages/admin/AdminResale.tsx
 */
