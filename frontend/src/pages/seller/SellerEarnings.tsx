
/*
 * PROJECT: Ticket Take It
 * PATH: frontend/src/pages/seller/SellerEarnings.tsx
 * STATUS: Seller financial command centre redesign
 * PURPOSE: Present balances, payouts, commission and transaction history clearly.
 * DETAILED EXPLANATION:
 * Preserves /finance/earnings, /finance/ledger and /finance/payouts.
 * Preserves payout details editing, CSV exports, currency separation,
 * commission calculations and the existing payout holding period.
 * Does not initiate or alter any payout or payment operation.
 */

import { useQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { Banknote, Clock, Percent, Wallet } from "lucide-react";
import ExportCsvButton from "../../components/ExportCsvButton";
import PayoutDetailsForm from "../../components/seller/PayoutDetailsForm";
import Alert from "../../components/ui/Alert";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import EmptyState from "../../components/ui/EmptyState";
import { PageSpinner } from "../../components/ui/Spinner";
import { api, errorMessage } from "../../lib/api";
import { LEDGER_LABEL, LEDGER_TONE, METHOD_LABEL, bpsText, money } from "../../lib/finance";
import { formatDate, formatDateTime } from "../../lib/format";
import type { Earnings, LedgerRow, PayoutRow } from "../../lib/financeTypes";
import { useAdminList } from "../../lib/useAdminList";
import { useTitle } from "../../lib/useTitle";
import { useNow } from "../../lib/useNow";

function Stat({
  icon: Icon,
  label,
  value,
  hint,
}: {
  icon: typeof Wallet;
  label: string;
  value: ReactNode;
  hint?: string;
}) {
  return (
    <Card className="border border-white/10 bg-black p-5">
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs font-bold uppercase tracking-widest text-white/50">
          {label}
        </span>
        <Icon className="size-5 text-[#FF5A1F]" aria-hidden="true" />
      </div>
      <div className="mt-4 wrap-break-word text-2xl font-black tracking-tight text-white tabular-nums">
        {value}
      </div>
      {hint ? <p className="mt-2 text-xs leading-5 text-white/45">{hint}</p> : null}
    </Card>
  );
}

function SectionHeading({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description: string;
}) {
  return (
    <div className="mb-4">
      <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#FF5A1F]">
        {eyebrow}
      </p>
      <h2 className="mt-2 text-xl font-black text-white">{title}</h2>
      <p className="mt-1 text-sm text-white/45">{description}</p>
    </div>
  );
}

export default function SellerEarnings() {
  useTitle("Earnings");

  const earnings = useQuery({
    queryKey: ["seller-earnings"],
    queryFn: () => api.get<Earnings>("/finance/earnings"),
    refetchInterval: 60_000,
  });

  const now = useNow();
  const ledger = useAdminList<LedgerRow>("seller-ledger", "/finance/ledger", {}, 20);
  const payouts = useAdminList<PayoutRow>("seller-payouts", "/finance/payouts", {}, 10);

  if (earnings.isPending) return <PageSpinner />;

  if (earnings.isError) {
    return (
      <div className="space-y-4">
        <Alert>{errorMessage(earnings.error)}</Alert>
        <Button variant="secondary" onClick={() => void earnings.refetch()}>
          Try again
        </Button>
      </div>
    );
  }

  const e = earnings.data;
  const several = e.currencies.length > 1;

  return (
    <div className="space-y-10">
      <section className="border-b border-white/10 pb-7">
        <p className="text-xs font-bold uppercase tracking-[0.24em] text-[#FF5A1F]">
          Organiser workspace / Finance
        </p>
        <h1 className="mt-3 text-3xl font-black tracking-tight text-white sm:text-4xl">
          Earnings and payouts
        </h1>
        <p className="mt-2 max-w-xl text-sm leading-6 text-white/55">
          Understand your event revenue, available balance, payout history and financial activity.
        </p>
      </section>

      <section className="rounded-xl border border-[#FF5A1F]/40 bg-black p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <Percent className="mt-1 size-5 shrink-0 text-[#FF5A1F]" aria-hidden="true" />
          <div>
            <h2 className="font-bold text-white">How your earnings work</h2>
            <p className="mt-2 text-sm leading-6 text-white/65">
              Buyers pay the ticket price. We keep{" "}
              <span className="font-bold text-[#FF5A1F]">{bpsText(e.feeBps)}</span> as
              commission and the rest is yours. Earnings from an event can be paid out{" "}
              <span className="font-bold text-white">
                {e.holdDays} {e.holdDays === 1 ? "day" : "days"}
              </span>{" "}
              after it ends, allowing cancellations and refunds to be settled first.
            </p>
          </div>
        </div>
      </section>

      <section className="space-y-5">
        <SectionHeading
          eyebrow="Financial position"
          title="Your balances"
          description="Balances are separated by currency. Amounts are not combined across currencies."
        />

        {e.currencies.length === 0 ? (
          <EmptyState
            icon={<Wallet className="size-6" aria-hidden="true" />}
            title="No earnings yet"
            text="When people buy tickets to your events, your earnings will appear here."
          />
        ) : (
          e.currencies.map((currency) => (
            <div key={currency.currency} className="space-y-3">
              {several ? (
                <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-[#FF5A1F]">
                  {currency.currency}
                </h3>
              ) : null}

              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <Stat
                  icon={Wallet}
                  label="Available to withdraw"
                  value={money(currency.availableCents, currency.currency)}
                  hint="Ready to be paid out"
                />
                <Stat
                  icon={Clock}
                  label="On hold"
                  value={money(currency.pendingCents, currency.currency)}
                  hint={`Released ${e.holdDays} days after each event`}
                />
                <Stat
                  icon={Banknote}
                  label="Paid out"
                  value={money(currency.paidOutCents, currency.currency)}
                  hint="Already sent to you"
                />
                <Stat
                  icon={Percent}
                  label="Commission"
                  value={money(currency.feesCents, currency.currency)}
                  hint={`On ${money(currency.grossCents, currency.currency)} of sales`}
                />
              </div>
            </div>
          ))
        )}
      </section>

      <section className="space-y-4">
        <SectionHeading
          eyebrow="Payment destination"
          title="Payout details"
          description="Manage the payout information associated with your organiser account."
        />
        <PayoutDetailsForm key={e.payoutUpdatedAt ?? "none"} earnings={e} />
      </section>

      <section>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <SectionHeading
            eyebrow="Disbursement history"
            title="Payouts"
            description="A record of funds already sent to your payout destination."
          />
          <ExportCsvButton
            fileName="payouts.csv"
            headers={["Date", "Method", "Reference", "Amount", "Currency"]}
            rows={payouts.items.map((payout) => [
              formatDateTime(payout.createdAt),
              METHOD_LABEL[payout.method],
              payout.reference ?? "",
              (payout.amountCents / 100).toFixed(2),
              payout.currency,
            ])}
          />
        </div>

        {payouts.query.isPending ? (
          <PageSpinner />
        ) : payouts.query.isError ? (
          <Alert>{errorMessage(payouts.query.error)}</Alert>
        ) : payouts.items.length === 0 ? (
          <Card className="border border-white/10 bg-black p-6 text-sm text-white/50">
            No payouts have been recorded yet.
          </Card>
        ) : (
          <div className="overflow-hidden rounded-xl border border-white/10 bg-black">
            <div className="overflow-x-auto">
              <table className="w-full min-w-120 text-left text-sm">
                <thead className="bg-white/4">
                  <tr className="border-b border-white/10 text-[11px] uppercase tracking-wider text-white/45">
                    <th className="px-5 py-4 font-semibold">Date</th>
                    <th className="px-5 py-4 font-semibold">Method</th>
                    <th className="px-5 py-4 font-semibold">Reference</th>
                    <th className="px-5 py-4 text-right font-semibold">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {payouts.items.map((payout) => (
                    <tr
                      key={payout.id}
                      className="border-b border-white/10 last:border-0 hover:bg-white/[0.035]"
                    >
                      <td className="px-5 py-4 text-white/60">
                        {formatDateTime(payout.createdAt)}
                      </td>
                      <td className="px-5 py-4 text-white">
                        {METHOD_LABEL[payout.method]}
                      </td>
                      <td className="px-5 py-4 text-white/50">
                        {payout.reference ?? "-"}
                      </td>
                      <td className="px-5 py-4 text-right font-bold tabular-nums text-white">
                        {money(payout.amountCents, payout.currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {payouts.query.hasNextPage ? (
          <div className="flex justify-center">
            <Button
              variant="secondary"
              loading={payouts.query.isFetchingNextPage}
              onClick={() => void payouts.query.fetchNextPage()}
            >
              Load more payouts
            </Button>
          </div>
        ) : null}
      </section>

      <section>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <SectionHeading
            eyebrow="Account activity"
            title="Transaction ledger"
            description="The financial record of sales, commissions, refunds and payouts."
          />
          <ExportCsvButton
            fileName="transactions.csv"
            headers={["Date", "Description", "Type", "Amount", "Currency", "Available from"]}
            rows={ledger.items.map((row) => [
              formatDateTime(row.createdAt),
              row.description ?? "",
              LEDGER_LABEL[row.type],
              (row.amountCents / 100).toFixed(2),
              row.currency,
              formatDate(row.availableAt),
            ])}
          />
        </div>

        {ledger.query.isPending ? (
          <PageSpinner />
        ) : ledger.query.isError ? (
          <Alert>{errorMessage(ledger.query.error)}</Alert>
        ) : ledger.items.length === 0 ? (
          <Card className="border border-white/10 bg-black p-6 text-sm text-white/50">
            No financial transactions have been recorded yet.
          </Card>
        ) : (
          <div className="overflow-hidden rounded-xl border border-white/10 bg-black">
            <div className="overflow-x-auto">
              <table className="w-full min-w-160 text-left text-sm">
                <thead className="bg-white/4">
                  <tr className="border-b border-white/10 text-[11px] uppercase tracking-wider text-white/45">
                    <th className="px-5 py-4 font-semibold">Date</th>
                    <th className="px-5 py-4 font-semibold">Description</th>
                    <th className="px-5 py-4 font-semibold">Transaction type</th>
                    <th className="px-5 py-4 text-right font-semibold">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {ledger.items.map((row) => {
                    const onHold =
                      row.type !== "PAYOUT" &&
                      new Date(row.availableAt).getTime() > now;

                    return (
                      <tr
                        key={row.id}
                        className="border-b border-white/10 last:border-0 hover:bg-white/[0.035]"
                      >
                        <td className="px-5 py-4 text-white/55">
                          {formatDateTime(row.createdAt)}
                        </td>
                        <td className="px-5 py-4 text-white/85">
                          {row.description ?? "-"}
                          {onHold ? (
                            <span className="mt-1 block text-xs text-[#FF5A1F]">
                              On hold until {formatDate(row.availableAt)}
                            </span>
                          ) : null}
                        </td>
                        <td className="px-5 py-4">
                          <Badge tone={LEDGER_TONE[row.type]}>
                            {LEDGER_LABEL[row.type]}
                          </Badge>
                        </td>
                        <td
                          className={`px-5 py-4 text-right font-bold tabular-nums ${
                            row.amountCents < 0 ? "text-[#FF5A1F]" : "text-white"
                          }`}
                        >
                          {money(row.amountCents, row.currency)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {ledger.query.hasNextPage ? (
          <div className="mt-4 flex justify-center">
            <Button
              variant="secondary"
              loading={ledger.query.isFetchingNextPage}
              onClick={() => void ledger.query.fetchNextPage()}
            >
              Load more transactions
            </Button>
          </div>
        ) : null}

        <p className="mt-4 text-xs leading-5 text-white/40">
          Negative amounts represent deductions such as commission, refunds and payouts.
          A refund also returns its commission. CSV exports cover the records currently loaded.
        </p>
      </section>
    </div>
  );
}

/*
 * END OF FILE: frontend/src/pages/seller/SellerEarnings.tsx
 */
