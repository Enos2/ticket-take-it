// ==========================================
// FILE: frontend/src/pages/seller/SellerTax.tsx
// PURPOSE: An organiser's VAT settings and a VAT report for any period, with a CSV file to download for filing.
// ==========================================
import { useState } from "react";
import type { FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Download, Landmark } from "lucide-react";
import Alert from "../../components/ui/Alert";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import EmptyState from "../../components/ui/EmptyState";
import { Field } from "../../components/ui/Field";
import { PageSpinner } from "../../components/ui/Spinner";
import { api, errorMessage } from "../../lib/api";
import { saveBlob } from "../../lib/download";
import { formatMoney } from "../../lib/format";
import { isValidPin, nairobiToday, startOfMonth } from "../../lib/tax";
import type { TaxReport, TaxSettings, TaxSettingsPayload } from "../../lib/tax";
import { useTitle } from "../../lib/useTitle";

// The settings form starts from what is saved. The parent gives it a new key when the saved settings change, so it starts again from them.
function SettingsForm({ saved }: { saved: TaxSettings }) {
  const queryClient = useQueryClient();

  const [pin, setPin] = useState(saved.kraPin ?? "");
  const [registered, setRegistered] = useState(saved.vatRegistered);
  const [rate, setRate] = useState(String(saved.vatRatePercent));
  const [showErrors, setShowErrors] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const save = useMutation({
    mutationFn: (payload: TaxSettingsPayload) => api.put<TaxSettings>("/tax/settings", payload),
    onSuccess: () => {
      setError(null);
      setDone(true);
      void queryClient.invalidateQueries({ queryKey: ["tax-settings"] });
      void queryClient.invalidateQueries({ queryKey: ["tax-report"] });
    },
    onError: (err) => {
      setDone(false);
      setError(errorMessage(err));
    },
  });

  const rateNumber = Number(rate);
  const errors: { pin?: string; rate?: string } = {};
  if (pin.trim() && !isValidPin(pin)) errors.pin = "A KRA PIN is a letter, 9 digits and a letter, for example P051234567Z";
  if (registered && !pin.trim()) errors.pin = "Enter your KRA PIN to charge VAT";
  if (registered && !(rate !== "" && Number.isFinite(rateNumber) && rateNumber >= 0 && rateNumber <= 50)) errors.rate = "Enter a rate from 0 to 50";

  function submit(e: FormEvent) {
    e.preventDefault();
    setDone(false);
    if (Object.keys(errors).length > 0) {
      setShowErrors(true);
      return;
    }
    setError(null);
    save.mutate({
      kraPin: pin.trim() ? pin.replace(/\s+/g, "").toUpperCase() : null,
      vatRegistered: registered,
      vatRatePercent: registered ? rateNumber : saved.vatRatePercent,
    });
  }

  return (
    <form onSubmit={submit} className="space-y-5" noValidate>
      {error ? <Alert>{error}</Alert> : null}
      {done ? <Alert variant="success">Saved. This applies to orders placed from now on. Earlier orders keep the VAT they were sold with.</Alert> : null}

      <Field
        label="KRA PIN"
        value={pin}
        onChange={(e) => {
          setPin(e.target.value.toUpperCase());
          setDone(false);
        }}
        maxLength={11}
        placeholder="P051234567Z"
        autoComplete="off"
        error={showErrors ? errors.pin : undefined}
      />

      <label className="flex cursor-pointer items-start gap-3 text-sm text-fg">
        <input
          type="checkbox"
          checked={registered}
          onChange={(e) => {
            setRegistered(e.target.checked);
            setDone(false);
          }}
          className="mt-0.5 size-4 accent-gold"
        />
        <span>
          <span className="block font-semibold">I am registered for VAT and charge it on my tickets</span>
          <span className="block text-muted">Your ticket prices are treated as already including VAT. Buyers see the VAT on their receipts.</span>
        </span>
      </label>

      {registered ? (
        <div className="max-w-45">
          <Field
            label="VAT rate (%)"
            inputMode="decimal"
            value={rate}
            onChange={(e) => {
              setRate(e.target.value);
              setDone(false);
            }}
            error={showErrors ? errors.rate : undefined}
          />
        </div>
      ) : null}

      <Button type="submit" loading={save.isPending}>
        Save tax settings
      </Button>
    </form>
  );
}

export default function SellerTax() {
  useTitle("Tax");

  const settings = useQuery({ queryKey: ["tax-settings"], queryFn: () => api.get<TaxSettings>("/tax/settings") });

  const today = nairobiToday();
  const [from, setFrom] = useState(startOfMonth(today));
  const [to, setTo] = useState(today);
  // The period that was applied. Typing a date changes the boxes only, so the report does not reload on every keystroke.
  const [period, setPeriod] = useState({ from: startOfMonth(today), to: today });

  const report = useQuery({
    queryKey: ["tax-report", period.from, period.to],
    queryFn: () => api.get<TaxReport>(`/tax/report?from=${period.from}&to=${period.to}`),
  });

  const download = useMutation({
    mutationFn: async () => saveBlob(await api.blob(`/tax/report.csv?from=${period.from}&to=${period.to}`), `vat-report-${period.from}-to-${period.to}.csv`),
  });

  if (settings.isPending) return <PageSpinner />;
  if (settings.isError) {
    return (
      <div className="space-y-4">
        <Alert>{errorMessage(settings.error)}</Alert>
        <Button variant="secondary" onClick={() => void settings.refetch()}>
          Try again
        </Button>
      </div>
    );
  }

  const periodOk = from !== "" && to !== "" && from <= to;
  const data = report.data;

  return (
    <div className="space-y-10">
      <div>
        <h2 className="text-xl font-bold text-fg">Tax</h2>
        <p className="mt-1 text-sm text-muted">Set up VAT for your tickets, then get a report for any period to help you file.</p>
      </div>

      <Alert variant="info">
        Buyers receive a receipt that shows the VAT. A receipt is not the same as a tax invoice: businesses registered for VAT in Kenya must issue tax invoices through KRA&apos;s
        eTIMS system. Check with your accountant whether the receipt is enough for you.
      </Alert>

      <section>
        <h3 className="mb-3 text-sm font-semibold tracking-widest text-gold uppercase">VAT settings</h3>
        <Card className="max-w-2xl p-6">
          <SettingsForm key={`${settings.data.kraPin}-${settings.data.vatRegistered}-${settings.data.vatRatePercent}`} saved={settings.data} />
        </Card>
      </section>

      <section>
        <h3 className="mb-3 text-sm font-semibold tracking-widest text-gold uppercase">VAT report</h3>

        <Card className="p-6">
          <form
            className="flex flex-wrap items-end gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (periodOk) setPeriod({ from, to });
            }}
          >
            <div className="w-44">
              <Field label="From" type="date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} />
            </div>
            <div className="w-44">
              <Field label="To" type="date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} />
            </div>
            <Button type="submit" variant="secondary" disabled={!periodOk}>
              Show report
            </Button>
            <Button
              type="button"
              icon={<Download className="size-4" aria-hidden="true" />}
              loading={download.isPending}
              disabled={!data}
              onClick={() => download.mutate()}
            >
              Download CSV
            </Button>
          </form>
          {download.isError ? (
            <div className="mt-4">
              <Alert>{errorMessage(download.error)}</Alert>
            </div>
          ) : null}
          <p className="mt-3 text-xs text-muted">Days are Nairobi days. A report can cover up to 366 days. Orders count on the day they were paid.</p>
        </Card>

        {report.isPending ? (
          <div className="mt-6">
            <PageSpinner />
          </div>
        ) : report.isError ? (
          <div className="mt-6 space-y-4">
            <Alert>{errorMessage(report.error)}</Alert>
          </div>
        ) : data && data.currencies.length === 0 ? (
          <div className="mt-6">
            <EmptyState icon={<Landmark className="size-6" aria-hidden="true" />} title="No paid orders in this period" text="Choose other dates, or come back after your next sale." />
          </div>
        ) : data ? (
          <div className="mt-6 space-y-8">
            {data.currencies.map((c) => (
              <div key={c.currency}>
                {data.currencies.length > 1 ? <h4 className="mb-3 text-sm font-semibold tracking-widest text-gold uppercase">{c.currency}</h4> : null}
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <Card className="p-5">
                    <p className="text-sm text-muted">Sales (VAT included)</p>
                    <p className="mt-2 text-2xl font-extrabold text-fg tabular-nums">{formatMoney(c.grossCents, c.currency)}</p>
                    <p className="mt-1 text-xs text-muted">
                      {c.orders} {c.orders === 1 ? "order" : "orders"}, {c.tickets} {c.tickets === 1 ? "ticket" : "tickets"}
                    </p>
                  </Card>
                  <Card className="p-5">
                    <p className="text-sm text-muted">VAT collected</p>
                    <p className="mt-2 text-2xl font-extrabold text-fg tabular-nums">{formatMoney(c.vatCents, c.currency)}</p>
                  </Card>
                  <Card className="p-5">
                    <p className="text-sm text-muted">Sales without VAT</p>
                    <p className="mt-2 text-2xl font-extrabold text-fg tabular-nums">{formatMoney(c.netCents, c.currency)}</p>
                  </Card>
                  <Card className="p-5">
                    <p className="text-sm text-muted">Refunded</p>
                    <p className="mt-2 text-2xl font-extrabold text-fg tabular-nums">{formatMoney(c.refundedGrossCents, c.currency)}</p>
                    <p className="mt-1 text-xs text-muted">Includes {formatMoney(c.refundedVatCents, c.currency)} VAT. Not in the figures to the left.</p>
                  </Card>
                </div>
              </div>
            ))}

            {data.rows.length > 0 ? (
              <Card className="overflow-x-auto">
                <table className="w-full min-w-160 text-left text-sm">
                  <thead>
                    <tr className="border-b border-line text-xs tracking-wide text-muted uppercase">
                      <th className="px-5 py-3 font-semibold">Date</th>
                      <th className="px-5 py-3 font-semibold">Order</th>
                      <th className="px-5 py-3 font-semibold">Event</th>
                      <th className="px-5 py-3 text-right font-semibold">Gross</th>
                      <th className="px-5 py-3 text-right font-semibold">VAT</th>
                      <th className="px-5 py-3 text-right font-semibold">Net</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.rows.map((r) => (
                      <tr key={`${r.reference}-${r.event}`} className="border-b border-line last:border-0">
                        <td className="px-5 py-3 text-muted">{r.day}</td>
                        <td className="px-5 py-3 font-mono text-xs text-fg">{r.reference}</td>
                        <td className="px-5 py-3 text-fg">{r.event}</td>
                        <td className="px-5 py-3 text-right tabular-nums text-fg">{formatMoney(r.grossCents, r.currency)}</td>
                        <td className="px-5 py-3 text-right tabular-nums text-muted">{formatMoney(r.vatCents, r.currency)}</td>
                        <td className="px-5 py-3 text-right tabular-nums text-muted">{formatMoney(r.netCents, r.currency)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Card>
            ) : null}
          </div>
        ) : null}
      </section>
    </div>
  );
}
// ==========================================
// END OF FILE: frontend/src/pages/seller/SellerTax.tsx
// ==========================================