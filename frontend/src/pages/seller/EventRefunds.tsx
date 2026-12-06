// ==========================================
// FILE: frontend/src/pages/seller/EventRefunds.tsx
// PURPOSE: Let buyers refund themselves until a set time before the event, and answer the refund requests of buyers who ask.
// ==========================================
import { useState } from "react";
import type { FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Undo2 } from "lucide-react";
import Alert from "../../components/ui/Alert";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import EmptyState from "../../components/ui/EmptyState";
import { Field } from "../../components/ui/Field";
import { PageSpinner } from "../../components/ui/Spinner";
import { api, errorMessage } from "../../lib/api";
import { formatDateTime, formatMoney } from "../../lib/format";
import { REFUND_STATUS_LABEL } from "../../lib/refunds";
import type { EventRefunds, OrganiserRefundRequest, RefundDecisionPayload, RefundDecisionResult, RefundRequestStatus, RefundSettingsPayload } from "../../lib/refunds";
import { canEditEvent } from "../../lib/seller";
import { useInvalidateEvent } from "../../lib/useInvalidateEvent";
import { useManagedEvent } from "../../lib/useManagedEvent";
import { useTitle } from "../../lib/useTitle";

const DEFAULT_HOURS = 48;

const TONE: Record<RefundRequestStatus, "neutral" | "gold" | "brand" | "ok"> = {
  PENDING: "gold",
  APPROVED: "ok",
  DECLINED: "neutral",
  CANCELLED: "neutral",
};

// ---------------------------------------------------------------- the setting

interface SettingsFormProps {
  eventId: string;
  hours: number | null;
  editable: boolean;
}

function SettingsForm({ eventId, hours, editable }: SettingsFormProps) {
  const queryClient = useQueryClient();

  const [enabled, setEnabled] = useState(hours !== null);
  const [value, setValue] = useState(String(hours ?? DEFAULT_HOURS));
  const [showErrors, setShowErrors] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const save = useMutation({
    mutationFn: (payload: RefundSettingsPayload) => api.put<EventRefunds>(`/refunds/events/${eventId}/settings`, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["seller-refunds", eventId] });
      setError(null);
      setSaved(true);
    },
    onError: (err) => {
      setSaved(false);
      setError(errorMessage(err));
    },
  });

  const number = /^\d+$/.test(value.trim()) ? Number(value.trim()) : NaN;
  const valueError = Number.isInteger(number) && number >= 0 && number <= 720 ? undefined : "Enter a number from 0 to 720";
  const dirty = enabled !== (hours !== null) || (enabled && number !== hours);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (enabled && valueError) {
      setShowErrors(true);
      return;
    }
    setSaved(false);
    setError(null);
    save.mutate({ selfRefundHours: enabled ? number : null });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6" noValidate>
      {error ? <Alert>{error}</Alert> : null}
      {saved ? <Alert variant="success">Your refund settings are saved.</Alert> : null}

      <label className="flex items-start gap-3">
        <input type="checkbox" className="mt-1 size-4" checked={enabled} disabled={!editable} onChange={(e) => setEnabled(e.target.checked)} />
        <span>
          <span className="block font-semibold text-fg">Let buyers cancel and get an automatic refund</span>
          <span className="block text-sm text-muted">
            Buyers get their money back with one click, with no need to ask you. Their tickets stop working and the sale is taken out of your earnings.
          </span>
        </span>
      </label>

      <Field
        label="Until how many hours before the event starts?"
        inputMode="numeric"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        error={showErrors && enabled ? valueError : undefined}
        disabled={!editable || !enabled}
        hint="For example 48 means a buyer can refund themselves up to 2 days before the start. After that they can still ask you. Use 0 to allow it until the event starts."
      />

      <Button type="submit" loading={save.isPending} disabled={!editable || !dirty}>
        Save settings
      </Button>
    </form>
  );
}

// ---------------------------------------------------------------- a request

interface RequestCardProps {
  request: OrganiserRefundRequest;
  editable: boolean;
  busy: boolean;
  onApprove: (request: OrganiserRefundRequest, note: string) => void;
  onDecline: (request: OrganiserRefundRequest, note: string) => void;
}

function RequestCard({ request, editable, busy, onApprove, onDecline }: RequestCardProps) {
  const [note, setNote] = useState("");
  const amount = formatMoney(request.order.totalCents, request.order.currency);

  return (
    <Card className="p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-semibold text-fg">{request.user.fullName}</p>
          <p className="text-sm text-muted">{request.user.email}</p>
        </div>
        <Badge tone={TONE[request.status]}>{REFUND_STATUS_LABEL[request.status]}</Badge>
      </div>

      <p className="mt-3 text-sm text-muted">
        Order {request.order.reference} · <span className="font-semibold text-fg">{amount}</span> · asked {formatDateTime(request.createdAt)}
      </p>
      <p className="mt-2 rounded-lg bg-ink p-3 text-sm text-fg">"{request.reason}"</p>

      {request.status === "PENDING" ? (
        <div className="mt-4 space-y-3">
          <Field
            label="A note for the buyer (optional)"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={500}
            disabled={busy}
          />
          <div className="flex flex-wrap gap-3">
            <Button size="sm" disabled={!editable || busy} onClick={() => onApprove(request, note)}>
              Approve and refund {amount}
            </Button>
            <Button size="sm" variant="ghost" disabled={busy} onClick={() => onDecline(request, note)}>
              Decline
            </Button>
          </div>
        </div>
      ) : request.decisionNote ? (
        <p className="mt-3 text-sm text-muted">Your note: "{request.decisionNote}"</p>
      ) : null}
    </Card>
  );
}

// ---------------------------------------------------------------- the page

export default function EventRefundsPage() {
  const { event } = useManagedEvent();
  useTitle(`${event.title} · Refunds`);

  const queryClient = useQueryClient();
  const invalidate = useInvalidateEvent();
  const editable = canEditEvent(event);

  const [approving, setApproving] = useState<{ request: OrganiserRefundRequest; note: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const query = useQuery({
    queryKey: ["seller-refunds", event.id],
    queryFn: () => api.get<EventRefunds>(`/refunds/events/${event.id}`),
  });

  const decide = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: RefundDecisionPayload }) =>
      api.post<RefundDecisionResult>(`/refunds/requests/${id}/decision`, payload),
    onSuccess: (result) => {
      setApproving(null);
      setError(null);
      setNotice(
        result.status === "DECLINED"
          ? "The request was declined and the buyer was told."
          : result.manualRefundRequired
            ? "Approved. The Ticket Take It team will send the money back by hand."
            : "Approved. The refund has started and the tickets were cancelled."
      );
      void queryClient.invalidateQueries({ queryKey: ["seller-refunds", event.id] });
      invalidate(event); // sales numbers and attendees changed too
    },
    onError: (err) => {
      setApproving(null);
      setNotice(null);
      setError(errorMessage(err));
      void queryClient.invalidateQueries({ queryKey: ["seller-refunds", event.id] });
    },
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

  const { selfRefundHours, requests } = query.data;
  const open = requests.filter((r) => r.status === "PENDING");
  const answered = requests.filter((r) => r.status !== "PENDING");

  const decideNow = (request: OrganiserRefundRequest, decision: RefundDecisionPayload["decision"], note: string) =>
    decide.mutate({ id: request.id, payload: { decision, note: note.trim() || undefined } });

  return (
    <div className="max-w-3xl space-y-10">
      <div>
        <h3 className="text-lg font-bold text-fg">Refunds</h3>
        <p className="text-sm text-muted">
          By default a buyer who changes their mind has to ask you. You can also let them refund themselves until a time you choose.
        </p>
      </div>

      {!editable ? <Alert variant="info">This event has ended or was cancelled, so refund settings can no longer be changed.</Alert> : null}

      <Card className="p-6">
        {/* The key restarts the form with the saved values after each save. */}
        <SettingsForm key={String(selfRefundHours)} eventId={event.id} hours={selfRefundHours} editable={editable} />
      </Card>

      <section>
        <h3 className="mb-3 text-sm font-semibold tracking-widest text-gold uppercase">Requests waiting for you ({open.length})</h3>

        {error ? (
          <div className="mb-4">
            <Alert>{error}</Alert>
          </div>
        ) : null}
        {notice ? (
          <div className="mb-4">
            <Alert variant="success">{notice}</Alert>
          </div>
        ) : null}

        {open.length === 0 ? (
          <EmptyState
            icon={<Undo2 className="size-6" aria-hidden="true" />}
            title="No requests waiting"
            text="When a buyer asks for a refund, you get an email and the request appears here."
          />
        ) : (
          <ul className="space-y-3">
            {open.map((request) => (
              <li key={request.id}>
                <RequestCard
                  request={request}
                  editable={editable}
                  busy={decide.isPending}
                  onApprove={(r, note) => setApproving({ request: r, note })}
                  onDecline={(r, note) => decideNow(r, "DECLINE", note)}
                />
              </li>
            ))}
          </ul>
        )}
      </section>

      {answered.length > 0 ? (
        <section>
          <h3 className="mb-3 text-sm font-semibold tracking-widest text-muted uppercase">Answered</h3>
          <ul className="space-y-3">
            {answered.map((request) => (
              <li key={request.id}>
                <RequestCard request={request} editable={editable} busy onApprove={() => undefined} onDecline={() => undefined} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <ConfirmDialog
        open={approving !== null}
        title={`Refund ${approving ? formatMoney(approving.request.order.totalCents, approving.request.order.currency) : ""}?`}
        confirmLabel="Approve and refund"
        danger
        loading={decide.isPending}
        onConfirm={() => approving && decideNow(approving.request, "APPROVE", approving.note)}
        onCancel={() => setApproving(null)}
      >
        <p>{approving?.request.user.fullName}'s tickets stop working and the money goes back to them automatically.</p>
        <p>The sale is taken out of your earnings. This cannot be undone.</p>
      </ConfirmDialog>
    </div>
  );
}
// ==========================================
// END OF FILE: frontend/src/pages/seller/EventRefunds.tsx
// ==========================================