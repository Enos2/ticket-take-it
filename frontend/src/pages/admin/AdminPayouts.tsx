
/*
 * PROJECT: Ticket Take It
 * PATH: frontend/src/pages/admin/AdminPayouts.tsx
 * STATUS: Dedicated financial administration workspace
 * PURPOSE: Manage seller balances, platform commission and recorded payouts.
 * DETAILED EXPLANATION:
 * - Preserves the existing financial API endpoints and response contracts.
 * - Keeps manual payout recording; this page does not initiate transfers.
 * - Preserves seller-specific commission configuration.
 * - Retains currency-aware balances, payout history and validation.
 * - Uses the dedicated black, white and electric orange admin identity.
 */

import { useState } from "react";
import type { ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Banknote,
  Building2,
  Clock3,
  Percent,
  ShieldCheck,
  Wallet,
} from "lucide-react";

import Alert from "../../components/ui/Alert";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import EmptyState from "../../components/ui/EmptyState";
import { Field, SelectField, TextAreaField } from "../../components/ui/Field";
import { PageSpinner } from "../../components/ui/Spinner";

import { api, errorMessage } from "../../lib/api";
import { METHOD_LABEL, bpsText, changedRecently, money } from "../../lib/finance";
import { formatDateTime } from "../../lib/format";
import type {
  AdminBalances,
  BalanceRow,
  PayoutMethod,
  PayoutRow,
} from "../../lib/financeTypes";
import { centsToInput, parseMoneyToCents } from "../../lib/seller";
import { useAdminList } from "../../lib/useAdminList";
import { useTitle } from "../../lib/useTitle";

function Stat({
  icon: Icon,
  label,
  value,
  hint,
  accent = false,
}: {
  icon: typeof Wallet;
  label: string;
  value: ReactNode;
  hint?: string;
  accent?: boolean;
}) {
  return (
    <Card className="border-white/10 bg-white/3 p-5">
      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-white/45">
        <Icon className="size-4 text-[#FF5A1F]" aria-hidden="true" />
        {label}
      </div>
      <div
        className={`mt-3 text-2xl font-black tabular-nums ${
          accent ? "text-[#FF5A1F]" : "text-white"
        }`}
      >
        {value}
      </div>
      {hint ? <p className="mt-2 text-xs text-white/40">{hint}</p> : null}
    </Card>
  );
}

function parsePercent(text: string): number | null | "invalid" {
  const value = text.trim();
  if (value === "") return null;
  if (!/^\d+(\.\d{1,2})?$/.test(value)) return "invalid";

  const basisPoints = Math.round(Number(value) * 100);
  return basisPoints > 5000 ? "invalid" : basisPoints;
}

export default function AdminPayouts() {
  useTitle("Payouts");

  const queryClient = useQueryClient();

  const [onlyDue, setOnlyDue] = useState(true);
  const [pay, setPay] = useState<BalanceRow | null>(null);
  const [rate, setRate] = useState<BalanceRow | null>(null);

  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<PayoutMethod>("MPESA");
  const [reference, setReference] = useState("");
  const [note, setNote] = useState("");
  const [percent, setPercent] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const balances = useQuery({
    queryKey: ["admin-balances", onlyDue],
    queryFn: () =>
      api.get<AdminBalances>(
        `/finance/admin/balances?limit=100&onlyDue=${onlyDue}`,
      ),
  });

  const history = useAdminList<PayoutRow>(
    "admin-payouts",
    "/finance/admin/payouts",
    {},
    15,
  );

  function refresh() {
    void queryClient.invalidateQueries({ queryKey: ["admin-balances"] });
    void queryClient.invalidateQueries({ queryKey: ["admin-payouts"] });
  }

  const record = useMutation({
    mutationFn: (body: {
      sellerId: string;
      currency: string;
      amountCents: number;
      method: PayoutMethod;
      reference?: string;
      note?: string;
    }) => api.post("/finance/admin/payouts", body),
    onSuccess: (_data, body) => {
      refresh();
      setPay(null);
      setError(null);
      setFormError(null);
      setNotice(
        `Recorded a payout of ${money(body.amountCents, body.currency)}. The seller was emailed.`,
      );
    },
    onError: (err) => setFormError(errorMessage(err)),
  });

  const setFee = useMutation({
    mutationFn: ({
      sellerId,
      feeBps,
    }: {
      sellerId: string;
      feeBps: number | null;
    }) =>
      api.patch(`/finance/admin/sellers/${sellerId}/fee`, {
        feeBps,
      }),
    onSuccess: (_data, { feeBps }) => {
      refresh();
      setRate(null);
      setError(null);
      setFormError(null);
      setNotice(
        feeBps === null
          ? "That seller is back on the platform default rate."
          : `Commission for that seller is now ${bpsText(feeBps)}, from their next sale.`,
      );
    },
    onError: (err) => setFormError(errorMessage(err)),
  });

  function openPay(row: BalanceRow) {
    setNotice(null);
    setError(null);
    setFormError(null);
    setAmount(centsToInput(row.availableCents));
    setMethod(row.seller?.payoutMethod === "BANK" ? "BANK" : "MPESA");
    setReference("");
    setNote("");
    setPay(row);
  }

  function openRate(row: BalanceRow) {
    setNotice(null);
    setError(null);
    setFormError(null);
    setPercent(
      row.seller?.feeBps != null
        ? String(row.seller.feeBps / 100)
        : "",
    );
    setRate(row);
  }

  function confirmPay() {
    if (!pay) return;

    const cents = parseMoneyToCents(amount);

    if (cents === null || cents <= 0) {
      setFormError("Enter the amount you sent.");
      return;
    }

    if (cents > pay.availableCents) {
      setFormError(
        `That is more than the ${money(pay.availableCents, pay.currency)} available.`,
      );
      return;
    }

    setFormError(null);

    record.mutate({
      sellerId: pay.sellerId,
      currency: pay.currency,
      amountCents: cents,
      method,
      reference: reference.trim() || undefined,
      note: note.trim() || undefined,
    });
  }

  function confirmRate() {
    if (!rate) return;

    const parsed = parsePercent(percent);

    if (parsed === "invalid") {
      setFormError(
        "Enter a percentage between 0 and 50, for example 7.5.",
      );
      return;
    }

    setFormError(null);
    setFee.mutate({
      sellerId: rate.sellerId,
      feeBps: parsed,
    });
  }

  const data = balances.data;

  return (
    <div className="space-y-7">
      <section className="rounded-2xl border border-white/10 bg-black p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2 text-[#FF5A1F]">
              <ShieldCheck className="size-4" aria-hidden="true" />
              <span className="text-[10px] font-black uppercase tracking-[0.2em]">
                Financial governance
              </span>
            </div>

            <h2 className="mt-3 text-2xl font-black tracking-tight text-white sm:text-3xl">
              Seller payouts
            </h2>

            <p className="mt-2 text-sm leading-6 text-white/50">
              Monitor what the platform owes organisers, manage
              commission rates and maintain a record of payments.
            </p>
          </div>

          <div className="rounded-xl border border-white/10 bg-white/3 px-4 py-3">
            <p className="text-[10px] font-bold uppercase tracking-widest text-white/40">
              Default commission
            </p>
            <p className="mt-1 text-xl font-black text-[#FF5A1F]">
              {data ? bpsText(data.defaultFeeBps) : "—"}
            </p>
          </div>
        </div>
      </section>

      <Alert variant="info">
        Nothing here sends money. Pay the seller yourself by M-Pesa or
        bank transfer, then record the payment here. The default
        commission is {data ? bpsText(data.defaultFeeBps) : "5%"},
        and earnings are released {data?.holdDays ?? 3} days after an
        event ends.
      </Alert>

      {notice ? <Alert variant="success">{notice}</Alert> : null}
      {error ? <Alert>{error}</Alert> : null}

      {data && data.totals.length > 0 ? (
        <section aria-label="Platform financial totals" className="space-y-5">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#FF5A1F]">
              Platform finances
            </p>
            <h3 className="mt-1 text-lg font-black text-white">
              Sales and obligations
            </h3>
          </div>

          {data.totals.map((total) => (
            <div key={total.currency}>
              {data.totals.length > 1 ? (
                <h4 className="mb-3 text-xs font-bold uppercase tracking-widest text-white/45">
                  {total.currency}
                </h4>
              ) : null}

              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <Stat
                  icon={Banknote}
                  label="Ticket sales"
                  value={money(total.grossCents, total.currency)}
                  hint="After refunds"
                />
                <Stat
                  icon={Percent}
                  label="Platform commission"
                  value={money(total.commissionCents, total.currency)}
                  accent
                />
                <Stat
                  icon={Wallet}
                  label="Owed to sellers"
                  value={money(total.owedCents, total.currency)}
                  hint="On hold plus available"
                />
                <Stat
                  icon={Building2}
                  label="Paid out"
                  value={money(total.paidOutCents, total.currency)}
                />
              </div>
            </div>
          ))}
        </section>
      ) : null}

      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#FF5A1F]">
              Organiser liabilities
            </p>
            <h3 className="mt-1 text-xl font-black text-white">
              Seller balances
            </h3>
          </div>

          <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-white/65">
            <input
              type="checkbox"
              checked={onlyDue}
              onChange={(event) => setOnlyDue(event.target.checked)}
              className="size-4 accent-[#FF5A1F]"
            />
            Only sellers with money due
          </label>
        </div>

        {balances.isPending ? (
          <PageSpinner />
        ) : balances.isError || !data ? (
          <div className="space-y-4">
            <Alert>{errorMessage(balances.error)}</Alert>
            <Button
              variant="secondary"
              onClick={() => void balances.refetch()}
            >
              Try again
            </Button>
          </div>
        ) : data.rows.length === 0 ? (
          <Card className="border-white/10 bg-white/2 p-7">
            <EmptyState
              icon={<Wallet className="size-6" aria-hidden="true" />}
              title={
                onlyDue
                  ? "Nobody is waiting to be paid"
                  : "No seller has earned anything yet"
              }
              text={
                onlyDue
                  ? "Earnings become payable a few days after an event ends. Untick the filter to see money still on hold."
                  : undefined
              }
            />
          </Card>
        ) : (
          <Card className="overflow-x-auto border-white/10 bg-white/2">
            <table className="w-full min-w-212.5 text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 bg-white/3 text-[10px] uppercase tracking-wider text-white/40">
                  <th className="px-5 py-4 font-bold">Seller</th>
                  <th className="px-5 py-4 text-right font-bold">Available</th>
                  <th className="px-5 py-4 text-right font-bold">On hold</th>
                  <th className="px-5 py-4 text-right font-bold">Paid out</th>
                  <th className="px-5 py-4 font-bold">Payout details</th>
                  <th className="px-5 py-4 font-bold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {data.rows.map((row) => {
                  const seller = row.seller;
                  const active = seller?.status === "APPROVED";

                  return (
                    <tr
                      key={`${row.sellerId}-${row.currency}`}
                      className="border-b border-white/10 align-top last:border-0"
                    >
                      <td className="px-5 py-4">
                        <span className="block font-bold text-white">
                          {seller?.businessName ?? "Unknown seller"}
                        </span>
                        <span className="mt-1 block text-xs text-white/40">
                          {seller?.user.email}
                        </span>
                        <span className="mt-2 flex flex-wrap gap-1">
                          {seller && !active ? (
                            <Badge tone="brand">
                              {seller.status.toLowerCase()}
                            </Badge>
                          ) : null}
                          <Badge>
                            {bpsText(
                              seller?.feeBps ?? data.defaultFeeBps,
                            )}
                            {seller?.feeBps == null ? " default" : " custom"}
                          </Badge>
                        </span>
                      </td>

                      <td className="px-5 py-4 text-right font-bold tabular-nums text-white">
                        {money(row.availableCents, row.currency)}
                      </td>

                      <td className="px-5 py-4 text-right tabular-nums text-white/55">
                        {money(row.pendingCents, row.currency)}
                      </td>

                      <td className="px-5 py-4 text-right tabular-nums text-white/55">
                        {money(row.paidOutCents, row.currency)}
                      </td>

                      <td className="max-w-60 px-5 py-4 text-white/55">
                        {seller?.payoutDetails ? (
                          <>
                            <span className="block font-semibold text-white">
                              {METHOD_LABEL[
                                seller.payoutMethod === "BANK"
                                  ? "BANK"
                                  : "MPESA"
                              ]}
                            </span>
                            <span className="mt-1 block wrap-break-word text-xs">
                              {seller.payoutDetails}
                            </span>
                            {changedRecently(seller.payoutUpdatedAt) ? (
                              <Badge tone="gold">Changed this week</Badge>
                            ) : null}
                          </>
                        ) : (
                          <span className="text-xs">
                            Not added yet
                          </span>
                        )}
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex flex-wrap gap-2">
                          <Button
                            size="sm"
                            disabled={row.availableCents <= 0 || !active}
                            onClick={() => openPay(row)}
                          >
                            Record payout
                          </Button>
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => openRate(row)}
                          >
                            Commission
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </Card>
        )}
      </section>

      <section className="space-y-4">
        <div className="border-b border-white/10 pb-4">
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#FF5A1F]">
            Financial records
          </p>
          <h3 className="mt-1 text-xl font-black text-white">
            Payout history
          </h3>
        </div>

        {history.query.isPending ? (
          <PageSpinner />
        ) : history.items.length === 0 ? (
          <Card className="border-white/10 bg-white/2 p-6 text-sm text-white/45">
            No payouts recorded yet.
          </Card>
        ) : (
          <Card className="overflow-x-auto border-white/10 bg-white/2">
            <table className="w-full min-w-162.5 text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 bg-white/3 text-[10px] uppercase tracking-wider text-white/40">
                  <th className="px-5 py-4 font-bold">Date</th>
                  <th className="px-5 py-4 font-bold">Seller</th>
                  <th className="px-5 py-4 font-bold">Method</th>
                  <th className="px-5 py-4 font-bold">Reference</th>
                  <th className="px-5 py-4 text-right font-bold">Amount</th>
                </tr>
              </thead>
              <tbody>
                {history.items.map((payout) => (
                  <tr
                    key={payout.id}
                    className="border-b border-white/10 last:border-0"
                  >
                    <td className="px-5 py-4 text-white/50">
                      {formatDateTime(payout.createdAt)}
                    </td>
                    <td className="px-5 py-4 font-semibold text-white">
                      {payout.seller?.businessName ?? "—"}
                    </td>
                    <td className="px-5 py-4 text-white/55">
                      {METHOD_LABEL[payout.method]}
                    </td>
                    <td className="px-5 py-4 text-white/45">
                      {payout.reference ?? "—"}
                    </td>
                    <td className="px-5 py-4 text-right font-bold tabular-nums text-white">
                      {money(payout.amountCents, payout.currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        )}

        {history.query.hasNextPage ? (
          <div className="flex justify-center">
            <Button
              variant="secondary"
              loading={history.query.isFetchingNextPage}
              onClick={() => void history.query.fetchNextPage()}
            >
              Load more payouts
            </Button>
          </div>
        ) : null}
      </section>

      <ConfirmDialog
        open={pay !== null}
        title={`Record a payout to ${pay?.seller?.businessName ?? "this seller"}`}
        confirmLabel="Record payout"
        loading={record.isPending}
        onConfirm={confirmPay}
        onCancel={() => setPay(null)}
      >
        <p className="text-sm leading-6 text-white/60">
          Only record this after the money has actually been sent. The
          amount leaves the seller's available balance and the seller
          receives an email.
        </p>

        <div className="space-y-4 pt-3">
          {formError ? <Alert>{formError}</Alert> : null}

          {pay && !pay.seller?.payoutDetails ? (
            <Alert variant="info">
              This seller has not added payout details yet.
            </Alert>
          ) : null}

          {pay?.seller &&
          changedRecently(pay.seller.payoutUpdatedAt) ? (
            <Alert variant="info">
              Their payout details changed in the last 7 days. Verify
              the change before sending money.
            </Alert>
          ) : null}

          {pay?.seller?.payoutDetails ? (
            <p className="text-sm text-white/65">
              Send to:{" "}
              <span className="font-semibold text-white">
                {pay.seller.payoutDetails}
              </span>
            </p>
          ) : null}

          <Field
            label={`Amount sent (${pay?.currency ?? ""})`}
            inputMode="decimal"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            hint={
              pay
                ? `Up to ${money(pay.availableCents, pay.currency)}. Partial payouts are allowed.`
                : undefined
            }
          />

          <SelectField
            label="Sent by"
            value={method}
            onChange={(event) =>
              setMethod(event.target.value as PayoutMethod)
            }
          >
            <option value="MPESA">M-Pesa</option>
            <option value="BANK">Bank transfer</option>
            <option value="OTHER">Other</option>
          </SelectField>

          <Field
            label="Reference (optional)"
            value={reference}
            maxLength={100}
            placeholder="M-Pesa receipt or bank reference"
            onChange={(event) => setReference(event.target.value)}
          />

          <TextAreaField
            label="Note (optional)"
            rows={2}
            maxLength={500}
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />
        </div>
      </ConfirmDialog>

      <ConfirmDialog
        open={rate !== null}
        title={`Commission for ${rate?.seller?.businessName ?? "this seller"}`}
        confirmLabel="Save rate"
        loading={setFee.isPending}
        onConfirm={confirmRate}
        onCancel={() => setRate(null)}
      >
        <p className="text-sm leading-6 text-white/60">
          This applies to the seller's future sales. Existing sales
          keep the commission rate that applied when they were made.
        </p>

        <div className="space-y-4 pt-3">
          {formError ? <Alert>{formError}</Alert> : null}

          <Field
            label="Commission (%)"
            inputMode="decimal"
            value={percent}
            placeholder={data ? String(data.defaultFeeBps / 100) : "5"}
            onChange={(event) => setPercent(event.target.value)}
            hint={`Leave empty to use the platform default of ${data ? bpsText(data.defaultFeeBps) : "5%"}. Maximum: 50%.`}
          />
        </div>
      </ConfirmDialog>
    </div>
  );
}

/*
 * END OF FILE: frontend/src/pages/admin/AdminPayouts.tsx
 */
