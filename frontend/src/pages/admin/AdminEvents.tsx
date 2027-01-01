
/*
 * PROJECT: Ticket Take It
 * PATH: frontend/src/pages/admin/AdminEvents.tsx
 * STATUS: Administration event moderation centre redesign
 * PURPOSE: Provide administrators with a dedicated event oversight workspace.
 * DETAILED EXPLANATION:
 * Preserves existing event listing, moderation, cancellation and refund APIs.
 * Retains approval, rejection, takedown, restoration and bulk refund workflows.
 * Keeps seller-facing moderation reasons and existing ticket protections.
 * Uses the black, white and electric orange administration identity.
 */

import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  CalendarDays,
  ChevronDown,
  ShieldCheck,
} from "lucide-react";

import BulkRefundPanel from "../../components/admin/BulkRefundPanel";
import Alert from "../../components/ui/Alert";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import Chips from "../../components/ui/Chips";
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import EmptyState from "../../components/ui/EmptyState";
import { TextAreaField } from "../../components/ui/Field";
import { PageSpinner } from "../../components/ui/Spinner";

import { api, errorMessage } from "../../lib/api";
import type { AdminEvent, CancelEventResult } from "../../lib/adminTypes";
import { cx } from "../../lib/cx";
import { TIER_LABEL } from "../../lib/events";
import { formatDateTime, formatMoney } from "../../lib/format";
import { displayStatus } from "../../lib/seller";
import { useAdminList } from "../../lib/useAdminList";
import { useTitle } from "../../lib/useTitle";
import type { EventStatus } from "../../lib/types";

type Filter = "" | EventStatus;
type Action = "approve" | "reject" | "takedown" | "restore";

const FILTERS: { label: string; value: Filter }[] = [
  { label: "Needs review", value: "PENDING_REVIEW" },
  { label: "On sale", value: "PUBLISHED" },
  { label: "Taken down", value: "TAKEN_DOWN" },
  { label: "Rejected", value: "REJECTED" },
  { label: "Drafts", value: "DRAFT" },
  { label: "Cancelled", value: "CANCELLED" },
  { label: "All events", value: "" },
];

interface Target {
  id: string;
  title: string;
}

interface RowProps {
  event: AdminEvent;
  busy: boolean;
  refunding: boolean;
  onApprove: () => void;
  onReject: () => void;
  onTakedown: () => void;
  onRestore: () => void;
  onCancel: () => void;
  onRefund: () => void;
}

function Metric({
  label,
  value,
  detail,
}: {
  label: string;
  value: string | number;
  detail: string;
}) {
  return (
    <Card className="border border-white/10 bg-black p-5">
      <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/40">
        {label}
      </p>
      <p className="mt-3 text-3xl font-black tabular-nums text-white">
        {value}
      </p>
      <p className="mt-1 text-xs text-white/40">{detail}</p>
    </Card>
  );
}

function EventRow({
  event,
  busy,
  refunding,
  onApprove,
  onReject,
  onTakedown,
  onRestore,
  onCancel,
  onRefund,
}: RowProps) {
  const [open, setOpen] = useState(event.status === "PENDING_REVIEW");

  const status = displayStatus(event);
  const capacity = event.ticketTypes.reduce(
    (sum, ticket) => sum + ticket.quantity,
    0
  );
  const taken = event.ticketTypes.reduce(
    (sum, ticket) => sum + ticket.sold,
    0
  );
  const live =
    event.status === "PUBLISHED" || event.status === "SOLD_OUT";

  return (
    <Card className="overflow-hidden border border-white/10 bg-black p-0">
      <div className="border-l-4 border-[#FF5A1F] p-5 sm:p-6">
        <div className="flex flex-col gap-5 xl:flex-row xl:items-start xl:justify-between">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-black text-white">
                {live ? (
                  <Link
                    to={`/events/${event.slug}`}
                    className="transition-colors hover:text-[#FF5A1F]"
                  >
                    {event.title}
                  </Link>
                ) : (
                  event.title
                )}
              </h2>
              <Badge tone={status.tone}>{status.label}</Badge>
              {event.seller.status !== "APPROVED" ? (
                <Badge tone="brand">
                  Seller {event.seller.status.toLowerCase()}
                </Badge>
              ) : null}
            </div>

            <p className="mt-2 text-sm text-white/55">
              Organiser: {event.seller.businessName}
            </p>
            <p className="mt-1 text-sm text-white/45">
              {formatDateTime(event.startsAt)} · {event.venue}, {event.city}
            </p>

            <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-white/40">
              <span>
                {taken.toLocaleString()} of {capacity.toLocaleString()} tickets
                sold or held
              </span>
              {event.submittedAt ? (
                <span>Submitted {formatDateTime(event.submittedAt)}</span>
              ) : null}
            </div>

            {event.reviewNote &&
            (event.status === "REJECTED" ||
              event.status === "TAKEN_DOWN") ? (
              <div className="mt-4 rounded-lg border border-white/10 bg-white/[0.03] p-3">
                <p className="text-[10px] font-bold uppercase tracking-widest text-[#FF5A1F]">
                  Moderation record
                </p>
                <p className="mt-1 text-sm leading-6 text-white/65">
                  {event.reviewNote}
                </p>
              </div>
            ) : null}
          </div>

          <div className="flex shrink-0 flex-wrap gap-2 xl:max-w-56 xl:justify-end">
            {event.status === "PENDING_REVIEW" ? (
              <>
                <Button size="sm" disabled={busy} onClick={onApprove}>
                  Approve
                </Button>
                <Button
                  size="sm"
                  variant="danger"
                  disabled={busy}
                  onClick={onReject}
                >
                  Reject
                </Button>
              </>
            ) : null}

            {live ? (
              <>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={busy}
                  onClick={onTakedown}
                >
                  Take down
                </Button>
                <Button
                  size="sm"
                  variant="danger"
                  disabled={busy}
                  onClick={onCancel}
                >
                  Cancel event
                </Button>
              </>
            ) : null}

            {event.status === "TAKEN_DOWN" ? (
              <>
                <Button size="sm" disabled={busy} onClick={onRestore}>
                  Restore
                </Button>
                <Button
                  size="sm"
                  variant="danger"
                  disabled={busy}
                  onClick={onCancel}
                >
                  Cancel event
                </Button>
              </>
            ) : null}

            {event.status === "CANCELLED" ? (
              <Button
                size="sm"
                variant="secondary"
                disabled={refunding}
                onClick={onRefund}
              >
                Refund orders
              </Button>
            ) : null}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          className="mt-5 inline-flex items-center gap-2 border-t border-white/10 pt-4 text-sm font-semibold text-[#FF5A1F] hover:text-white"
        >
          {open ? "Hide event details" : "Inspect event details"}
          <ChevronDown
            className={cx(
              "size-4 transition-transform",
              open && "rotate-180"
            )}
            aria-hidden="true"
          />
        </button>

        {open ? (
          <div className="mt-4 grid gap-6 border-t border-white/10 pt-5 lg:grid-cols-2">
            <div>
              <h3 className="mb-3 text-[10px] font-bold uppercase tracking-[0.18em] text-[#FF5A1F]">
                Event information
              </h3>
              <p className="whitespace-pre-line text-sm leading-6 text-white/65">
                {event.description}
              </p>
              <p className="mt-4 text-sm leading-6 text-white/45">
                {formatDateTime(event.startsAt)} to{" "}
                {formatDateTime(event.endsAt)}
                <br />
                {event.venue}, {event.city}, {event.country}
              </p>
              {event.bannerUrl ? (
                <img
                  src={event.bannerUrl}
                  alt=""
                  loading="lazy"
                  className="mt-4 max-h-48 w-full rounded-lg border border-white/10 object-cover"
                />
              ) : null}
            </div>

            <div>
              <h3 className="mb-3 text-[10px] font-bold uppercase tracking-[0.18em] text-[#FF5A1F]">
                Ticket inventory
              </h3>
              {event.ticketTypes.length === 0 ? (
                <p className="text-sm text-white/45">No ticket types.</p>
              ) : (
                <ul className="space-y-2">
                  {event.ticketTypes.map((ticket, index) => (
                    <li
                      key={`${ticket.name}-${index}`}
                      className="flex items-start justify-between gap-3 rounded-lg border border-white/10 bg-white/[0.025] p-3"
                    >
                      <div>
                        <p className="text-sm font-semibold text-white">
                          {ticket.name}
                        </p>
                        <p className="mt-1 text-xs text-white/40">
                          {TIER_LABEL[ticket.tier]}
                          {!ticket.isActive ? " · Off sale" : ""}
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="text-sm font-bold text-white">
                          {formatMoney(ticket.priceCents, ticket.currency)}
                        </p>
                        <p className="mt-1 text-xs text-white/40">
                          {ticket.quantity} tickets
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        ) : null}
      </div>
    </Card>
  );
}

export default function AdminEvents() {
  useTitle("Event moderation");

  const queryClient = useQueryClient();

  const [filter, setFilter] = useState<Filter>("PENDING_REVIEW");
  const [dialog, setDialog] = useState<{
    kind: "reject" | "takedown";
    event: Target;
  } | null>(null);
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState<Target | null>(null);
  const [refundConfirm, setRefundConfirm] = useState<Target | null>(null);
  const [refunding, setRefunding] = useState<Target | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{
    text: string;
    event?: Target;
    canRefund?: boolean;
  } | null>(null);

  const { query, items, total } = useAdminList<AdminEvent>(
    "admin-events",
    "/admin/events",
    { status: filter }
  );

  const pendingCount = items.filter(
    (event) => event.status === "PENDING_REVIEW"
  ).length;
  const liveCount = items.filter(
    (event) =>
      event.status === "PUBLISHED" || event.status === "SOLD_OUT"
  ).length;

  function refresh() {
    void queryClient.invalidateQueries({ queryKey: ["admin-events"] });
    void queryClient.invalidateQueries({ queryKey: ["admin-stats"] });
    void queryClient.invalidateQueries({ queryKey: ["events"] });
  }

  const moderate = useMutation({
    mutationFn: ({
      event,
      action,
      why,
    }: {
      event: Target;
      action: Action;
      why?: string;
    }) =>
      api.post(
        `/admin/events/${event.id}/${action}`,
        why ? { reason: why } : {}
      ),
    onSuccess: (_data, { event, action }) => {
      refresh();
      setDialog(null);
      setReason("");
      setReasonError(null);
      setError(null);
      setNotice({
        text:
          action === "approve"
            ? `${event.title} is approved and live.`
            : action === "reject"
              ? `${event.title} was sent back to the seller. The reason is available to them.`
              : action === "takedown"
                ? `${event.title} has been taken down. Sales are paused; existing tickets are not changed.`
                : `${event.title} is live again.`,
      });
    },
    onError: (err) => {
      setDialog(null);
      setNotice(null);
      setError(errorMessage(err));
    },
  });

  const cancel = useMutation({
    mutationFn: (event: Target) =>
      api.post<CancelEventResult>(`/events/${event.id}/cancel`),
    onSuccess: (result, event) => {
      refresh();
      setCancelling(null);
      setError(null);
      setNotice({
        event,
        canRefund: result.paidOrdersToRefund > 0,
        text:
          result.paidOrdersToRefund > 0
            ? `${event.title} is cancelled. ${result.paidOrdersToRefund} paid orders are waiting for a refund.`
            : `${event.title} is cancelled. No paid orders require a refund.`,
      });
    },
    onError: (err) => {
      setCancelling(null);
      setNotice(null);
      setError(errorMessage(err));
    },
  });

  function startDialog(kind: "reject" | "takedown", event: AdminEvent) {
    setNotice(null);
    setError(null);
    setReason("");
    setReasonError(null);
    setDialog({
      kind,
      event: { id: event.id, title: event.title },
    });
  }

  function confirmReason() {
    if (!dialog) return;

    const trimmed = reason.trim();

    if (trimmed.length < 5) {
      setReasonError("Please provide a reason of at least 5 characters.");
      return;
    }

    moderate.mutate({
      event: dialog.event,
      action: dialog.kind,
      why: trimmed,
    });
  }

  function direct(action: "approve" | "restore", event: AdminEvent) {
    setNotice(null);
    setError(null);
    moderate.mutate({
      event: { id: event.id, title: event.title },
      action,
    });
  }

  return (
    <div className="space-y-8">
      <section className="border-b border-white/10 pb-7">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-[#FF5A1F]">
              <ShieldCheck className="size-4" aria-hidden="true" />
              Platform governance
            </p>
            <h1 className="mt-3 text-3xl font-black tracking-tight text-white sm:text-4xl">
              Event moderation
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-white/45">
              Review submitted events, enforce platform standards and oversee
              event lifecycle decisions.
            </p>
          </div>
          <div className="rounded-lg border border-white/10 bg-black px-4 py-3">
            <p className="text-[10px] font-bold uppercase tracking-widest text-white/40">
              Current records
            </p>
            <p className="mt-1 text-2xl font-black text-white tabular-nums">
              {total.toLocaleString()}
            </p>
          </div>
        </div>
      </section>

      <section className="grid gap-3 sm:grid-cols-3">
        <Metric
          label="Loaded records"
          value={items.length}
          detail="Events in the current view"
        />
        <Metric
          label="Awaiting review"
          value={pendingCount}
          detail="Pending events currently loaded"
        />
        <Metric
          label="Published"
          value={liveCount}
          detail="Live events currently loaded"
        />
      </section>

      <section className="space-y-4">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#FF5A1F]">
            Moderation queue
          </p>
          <h2 className="mt-1 text-xl font-black text-white">
            Event records
          </h2>
        </div>
        <Chips
          label="Filter events"
          options={FILTERS}
          value={filter}
          onChange={setFilter}
        />
      </section>

      <div className="space-y-3 empty:hidden">
        {error ? <Alert>{error}</Alert> : null}
        {notice ? (
          <Alert variant="success">
            <p>{notice.text}</p>
            {notice.canRefund && notice.event ? (
              <Button
                size="sm"
                className="mt-3"
                onClick={() => {
                  setRefundConfirm(notice.event ?? null);
                  setNotice(null);
                }}
              >
                Start refunds
              </Button>
            ) : null}
          </Alert>
        ) : null}
      </div>

      {refunding ? (
        <BulkRefundPanel
          key={refunding.id}
          event={refunding}
          onClose={() => setRefunding(null)}
        />
      ) : null}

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
          icon={<CalendarDays className="size-6" aria-hidden="true" />}
          title={
            filter === "PENDING_REVIEW"
              ? "No events awaiting review"
              : "No events in this view"
          }
          text={
            filter === "PENDING_REVIEW"
              ? "Newly submitted events will appear here. Select All events to inspect other records."
              : "There are no event records matching this filter."
          }
        />
      ) : (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm text-white/45">
              Showing {items.length} of {total} matching events
            </p>
            <span className="text-xs text-white/35">
              Decisions are recorded by the platform
            </span>
          </div>

          <ul className="space-y-4">
            {items.map((event) => (
              <li key={event.id}>
                <EventRow
                  event={event}
                  busy={moderate.isPending || cancel.isPending}
                  refunding={refunding !== null}
                  onApprove={() => direct("approve", event)}
                  onReject={() => startDialog("reject", event)}
                  onTakedown={() => startDialog("takedown", event)}
                  onRestore={() => direct("restore", event)}
                  onCancel={() => {
                    setNotice(null);
                    setError(null);
                    setCancelling({
                      id: event.id,
                      title: event.title,
                    });
                  }}
                  onRefund={() =>
                    setRefundConfirm({
                      id: event.id,
                      title: event.title,
                    })
                  }
                />
              </li>
            ))}
          </ul>

          {query.hasNextPage ? (
            <div className="flex justify-center pt-3">
              <Button
                variant="secondary"
                loading={query.isFetchingNextPage}
                onClick={() => void query.fetchNextPage()}
              >
                Load more events
              </Button>
            </div>
          ) : null}
        </section>
      )}

      <ConfirmDialog
        open={dialog !== null}
        title={
          dialog?.kind === "reject"
            ? `Reject ${dialog.event.title}?`
            : `Take down ${dialog?.event.title ?? "this event"}?`
        }
        confirmLabel={
          dialog?.kind === "reject" ? "Reject event" : "Take down event"
        }
        danger
        loading={moderate.isPending}
        onConfirm={confirmReason}
        onCancel={() => setDialog(null)}
      >
        {dialog?.kind === "reject" ? (
          <p>
            The seller will receive your reason. They can correct the event
            information and submit it again.
          </p>
        ) : (
          <>
            <p>
              Ticket sales stop and the event is hidden from the public site.
              Existing orders and tickets are not changed by this action.
            </p>
            <p>You can restore the event later or cancel it separately.</p>
          </>
        )}
        <div className="pt-2">
          <TextAreaField
            label="Reason (visible to the seller)"
            rows={3}
            maxLength={500}
            value={reason}
            onChange={(event) => {
              setReason(event.target.value);
              setReasonError(null);
            }}
            error={reasonError ?? undefined}
          />
        </div>
      </ConfirmDialog>

      <ConfirmDialog
        open={cancelling !== null}
        title={`Cancel ${cancelling?.title ?? "this event"}?`}
        confirmLabel="Cancel event"
        cancelLabel="Keep event"
        danger
        loading={cancel.isPending}
        onConfirm={() => cancelling && cancel.mutate(cancelling)}
        onCancel={() => setCancelling(null)}
      >
        <p>
          Ticket sales stop and issued tickets stop working. This action
          cannot be undone.
        </p>
        <p>
          Customers with paid orders are notified and become eligible for the
          applicable refund process.
        </p>
      </ConfirmDialog>

      <ConfirmDialog
        open={refundConfirm !== null}
        title={`Refund paid orders for ${refundConfirm?.title ?? "this event"}?`}
        confirmLabel="Start refunds"
        danger
        onConfirm={() => {
          setRefunding(refundConfirm);
          setRefundConfirm(null);
        }}
        onCancel={() => setRefundConfirm(null)}
      >
        <p>
          This starts the existing bulk refund workflow for paid orders
          associated with this event.
        </p>
        <p>
          Paystack refunds may be processed automatically. M-Pesa refunds
          requiring manual handling appear in the Refunds queue.
        </p>
      </ConfirmDialog>
    </div>
  );
}

/*
 * END OF FILE: frontend/src/pages/admin/AdminEvents.tsx
 */
