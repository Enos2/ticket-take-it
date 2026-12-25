// ==========================================
// FILE: frontend/src/pages/seller/EventPromos.tsx
// PURPOSE: Create promo codes for an event, share them as links, see how often each was used, and switch them off or delete them.
// ==========================================
import { useState } from "react";
import type { FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Tag } from "lucide-react";
import Alert from "../../components/ui/Alert";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import EmptyState from "../../components/ui/EmptyState";
import { Field, SelectField } from "../../components/ui/Field";
import { PageSpinner } from "../../components/ui/Spinner";
import { api, errorMessage } from "../../lib/api";
import { nairobiInputToIso } from "../../lib/datetime";
import { formatDateTime } from "../../lib/format";
import { promoShareUrl } from "../../lib/promoLink";
import { PROMO_STATE_LABEL, promoState, promoValueLabel } from "../../lib/promos";
import type { CreatePromoPayload, PromoCode, UpdatePromoPayload } from "../../lib/promos";
import { useManagedEvent } from "../../lib/useManagedEvent";
import { useTitle } from "../../lib/useTitle";

const CODE_PATTERN = /^[A-Za-z0-9_-]{3,32}$/;

export default function EventPromos() {
  const { event } = useManagedEvent();
  useTitle(`${event.title} · Promo codes`);

  const queryClient = useQueryClient();
  const currency = event.ticketTypes[0]?.currency ?? "KES";
  const key = ["seller-promos", event.id];

  const [code, setCode] = useState("");
  const [kind, setKind] = useState<"percent" | "amount">("percent");
  const [value, setValue] = useState("");
  const [maxUses, setMaxUses] = useState("");
  const [perBuyer, setPerBuyer] = useState("1");
  const [endsAt, setEndsAt] = useState("");
  const [showErrors, setShowErrors] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [listError, setListError] = useState<string | null>(null);
  const [removing, setRemoving] = useState<PromoCode | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const query = useQuery({ queryKey: key, queryFn: () => api.get<PromoCode[]>(`/events/${event.id}/promos`) });

  const create = useMutation({
    mutationFn: (payload: CreatePromoPayload) => api.post<PromoCode>(`/events/${event.id}/promos`, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: key });
      setCode("");
      setValue("");
      setMaxUses("");
      setEndsAt("");
      setPerBuyer("1");
      setFormError(null);
      setShowErrors(false);
    },
    onError: (err) => setFormError(errorMessage(err)),
  });

  const update = useMutation({
    mutationFn: ({ id, ...body }: UpdatePromoPayload & { id: string }) => api.patch(`/events/${event.id}/promos/${id}`, body),
    onSuccess: () => {
      setListError(null);
      void queryClient.invalidateQueries({ queryKey: key });
    },
    onError: (err) => setListError(errorMessage(err)),
  });

  const remove = useMutation({
    mutationFn: (id: string) => api.delete(`/events/${event.id}/promos/${id}`),
    onSuccess: () => {
      setRemoving(null);
      setListError(null);
      void queryClient.invalidateQueries({ queryKey: key });
    },
    onError: (err) => {
      setRemoving(null);
      setListError(errorMessage(err));
    },
  });

  async function copyLink(promo: PromoCode) {
    const link = promoShareUrl(event.slug, promo.code);
    try {
      await navigator.clipboard.writeText(link);
      setListError(null);
      setCopiedId(promo.id);
    } catch {
      setListError(`Could not copy. The link is ${link}`);
    }
  }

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

  // ---- validation ----
  const number = /^\d+(\.\d+)?$/.test(value) ? Number(value) : NaN;
  const errors: { code?: string; value?: string; maxUses?: string } = {};
  if (!CODE_PATTERN.test(code.trim())) errors.code = "3 to 32 letters, numbers, dashes or underscores";
  if (kind === "percent") {
    if (!Number.isInteger(number) || number < 1 || number > 100) errors.value = "Enter a whole percentage from 1 to 100";
  } else if (!(number > 0)) {
    errors.value = "Enter the amount to take off";
  }
  if (maxUses !== "" && !(/^\d+$/.test(maxUses) && Number(maxUses) >= 1)) errors.maxUses = "Enter a whole number, or leave empty for no limit";

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (Object.keys(errors).length > 0) {
      setShowErrors(true);
      return;
    }
    setFormError(null);
    create.mutate({
      code: code.trim().toUpperCase(),
      ...(kind === "percent" ? { percentOff: number } : { amountOffCents: Math.round(number * 100) }),
      ...(maxUses !== "" ? { maxUses: Number(maxUses) } : {}),
      perUserLimit: perBuyer === "any" ? null : Number(perBuyer),
      ...(endsAt ? { endsAt: nairobiInputToIso(endsAt) } : {}),
    });
  }

  const promos = query.data;

  return (
    <div className="space-y-8">
      <div>
        <h3 className="text-lg font-bold text-fg">Promo codes</h3>
        <p className="text-sm text-muted">
          Give buyers a discount with a code. It takes money off the tickets of this event only, and you are paid for what the buyer actually pays.
        </p>
      </div>

      <section>
        <h3 className="mb-3 text-sm font-semibold tracking-widest text-gold uppercase">New code</h3>
        <Card className="p-6">
          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            {formError ? <Alert>{formError}</Alert> : null}

            <div className="grid gap-5 sm:grid-cols-3">
              <Field
                label="Code"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                maxLength={32}
                placeholder="EARLY25"
                error={showErrors ? errors.code : undefined}
              />
              <SelectField label="Takes off" value={kind} onChange={(e) => setKind(e.target.value as "percent" | "amount")}>
                <option value="percent">A percentage</option>
                <option value="amount">A fixed amount</option>
              </SelectField>
              <Field
                label={kind === "percent" ? "Percent off" : `Amount off (${currency})`}
                inputMode="decimal"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                error={showErrors ? errors.value : undefined}
              />
            </div>

            <div className="grid gap-5 sm:grid-cols-3">
              <Field
                label="Total uses (optional)"
                inputMode="numeric"
                value={maxUses}
                onChange={(e) => setMaxUses(e.target.value)}
                hint="Empty means no limit."
                error={showErrors ? errors.maxUses : undefined}
              />
              <SelectField label="Uses per buyer" value={perBuyer} onChange={(e) => setPerBuyer(e.target.value)}>
                <option value="1">Once</option>
                <option value="2">Twice</option>
                <option value="5">Five times</option>
                <option value="any">Any number</option>
              </SelectField>
              <Field label="Ends (optional)" type="datetime-local" value={endsAt} onChange={(e) => setEndsAt(e.target.value)} hint="Nairobi time." />
            </div>

            <Button type="submit" loading={create.isPending}>
              Create code
            </Button>
          </form>
        </Card>
      </section>

      <section>
        <h3 className="mb-3 text-sm font-semibold tracking-widest text-gold uppercase">Your codes</h3>

        {listError ? (
          <div className="mb-4">
            <Alert>{listError}</Alert>
          </div>
        ) : null}

        {promos.length === 0 ? (
          <EmptyState
            icon={<Tag className="size-6" aria-hidden="true" />}
            title="No promo codes yet"
            text="Create a code above and share it with your audience."
          />
        ) : (
          <ul className="space-y-3">
            {promos.map((p) => {
              const state = promoState(p);
              return (
                <li key={p.id}>
                  <Card className="p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-base font-bold text-fg">{p.code}</span>
                          <Badge tone={state === "on" ? "ok" : "neutral"}>{PROMO_STATE_LABEL[state]}</Badge>
                        </p>
                        <p className="mt-1 text-sm text-muted">{promoValueLabel(p, currency)}</p>
                      </div>
                      <div className="text-right text-sm text-muted">
                        <p>
                          Used {p.usedCount}
                          {p.maxUses !== null ? ` of ${p.maxUses}` : ""} {p.usedCount === 1 ? "time" : "times"}
                        </p>
                        <p className="text-xs">
                          {p.perUserLimit === null ? "Any number of uses per buyer" : `${p.perUserLimit} per buyer`}
                          {p.endsAt ? ` · ends ${formatDateTime(p.endsAt)}` : ""}
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
                      {state === "on" && event.status === "PUBLISHED" ? (
                        <Button size="sm" variant="secondary" onClick={() => void copyLink(p)}>
                          {copiedId === p.id ? "Link copied" : "Copy link"}
                        </Button>
                      ) : null}
                      <Button
                        size="sm"
                        variant="secondary"
                        loading={update.isPending && update.variables?.id === p.id}
                        onClick={() => update.mutate({ id: p.id, isActive: !p.isActive })}
                      >
                        {p.isActive ? "Switch off" : "Switch on"}
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => setRemoving(p)}>
                        Delete
                      </Button>
                    </div>
                  </Card>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <ConfirmDialog
        open={removing !== null}
        title="Delete this code?"
        confirmLabel="Delete"
        danger
        loading={remove.isPending}
        onConfirm={() => removing && remove.mutate(removing.id)}
        onCancel={() => setRemoving(null)}
      >
        <p>{removing?.code} will stop working straight away.</p>
        <p>A code that was already used is kept for your records and switched off instead of deleted. Orders that used it are not changed.</p>
      </ConfirmDialog>
    </div>
  );
}
// ==========================================
// END OF FILE: frontend/src/pages/seller/EventPromos.tsx
// ==========================================