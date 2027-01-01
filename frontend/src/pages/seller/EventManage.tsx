/*
 * PROJECT: Ticket Take It
 * PATH: frontend/src/pages/seller/EventManage.tsx
 * STATUS: Seller event-management workspace redesign
 * PURPOSE: Provide organisers with a dedicated control centre for each event.
 * DETAILED EXPLANATION:
 * Preserves event loading, submission, withdrawal, publishing,
 * unpublishing, cancellation, deletion and duplication workflows.
 * Preserves all existing event-management routes and API contracts.
 */

import { useState } from "react";
import {
  Link,
  NavLink,
  Outlet,
  useNavigate,
  useParams,
} from "react-router-dom";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  CalendarDays,
  CalendarX2,
  ExternalLink,
  FileText,
  Image,
  MessageSquare,
  Plus,
  ScanLine,
  Send,
  Settings,
  Ticket,
  Trash2,
  Users,
  Wallet,
  XCircle,
} from "lucide-react";

import Alert from "../../components/ui/Alert";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import DuplicateEventButton from "../../components/seller/DuplicateEventButton";
import EmptyState from "../../components/ui/EmptyState";
import { PageSpinner } from "../../components/ui/Spinner";
import { buttonClasses } from "../../components/ui/styles";

import {
  ApiRequestError,
  api,
  errorMessage,
} from "../../lib/api";
import { cx } from "../../lib/cx";
import { formatDateTime } from "../../lib/format";
import { displayStatus } from "../../lib/seller";
import { useInvalidateEvent } from "../../lib/useInvalidateEvent";
import { useTitle } from "../../lib/useTitle";
import type { SellerEvent } from "../../lib/types";

type Confirm = "unpublish" | "cancel" | "delete" | null;

interface CancelResult {
  event: SellerEvent;
  paidOrdersToRefund: number;
}

const sections = [
  { label: "Overview", suffix: "", icon: CalendarDays, end: true },
  { label: "Sales", suffix: "/sales", icon: Wallet },
  { label: "Tickets", suffix: "/tickets", icon: Ticket },
  { label: "Seating", suffix: "/seating", icon: Settings },
  { label: "Guests", suffix: "/guests", icon: Users },
  { label: "Resale", suffix: "/resale", icon: Ticket },
  { label: "Refunds", suffix: "/refunds", icon: Wallet },
  { label: "Messages", suffix: "/messages", icon: MessageSquare },
  { label: "Promo codes", suffix: "/promos", icon: Plus },
  { label: "Waitlist", suffix: "/waitlist", icon: Users },
  { label: "Gallery", suffix: "/gallery", icon: Image },
  { label: "Details", suffix: "/details", icon: FileText },
  { label: "Door", suffix: "/door", icon: ScanLine },
  { label: "Attendees", suffix: "/attendees", icon: Users },
];

const tabClass = ({ isActive }: { isActive: boolean }) =>
  cx(
    "flex shrink-0 items-center gap-2 rounded-lg px-3.5 py-2.5 text-xs font-bold transition-colors",
    isActive
      ? "bg-[#FF5A1F] text-black"
      : "border border-white/10 bg-black text-white/55 hover:border-white/25 hover:text-white",
  );

export default function EventManage() {
  const { eventId } = useParams<{ eventId: string }>();
  const navigate = useNavigate();
  const invalidate = useInvalidateEvent();

  const [confirm, setConfirm] = useState<Confirm>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const query = useQuery({
    queryKey: ["seller-event", eventId],
    queryFn: () => api.get<SellerEvent>(`/sellers/events/${eventId}`),
    enabled: Boolean(eventId),
  });

  const event = query.data;
  useTitle(event?.title);

  function fail(err: unknown) {
    setConfirm(null);
    setNotice(null);
    setActionError(errorMessage(err));
  }

  const submit = useMutation({
    mutationFn: () => api.post<SellerEvent>(`/events/${eventId}/submit`),
    onSuccess: (updated) => {
      invalidate(updated);
      setActionError(null);
      setNotice(
        updated.status === "PUBLISHED"
          ? "Your event is live. People can now find it and buy tickets."
          : "Sent for review. You will see the decision on this page.",
      );
    },
    onError: fail,
  });

  const withdraw = useMutation({
    mutationFn: () => api.post<SellerEvent>(`/events/${eventId}/withdraw`),
    onSuccess: (updated) => {
      invalidate(updated);
      setActionError(null);
      setNotice(
        "Taken back out of review. It is a draft again, so you can edit it.",
      );
    },
    onError: fail,
  });

  const unpublish = useMutation({
    mutationFn: () => api.post<SellerEvent>(`/events/${eventId}/unpublish`),
    onSuccess: (updated) => {
      invalidate(updated);
      setConfirm(null);
      setActionError(null);
      setNotice(
        "The event is back to a draft and hidden from the public. It needs approval again before it goes live.",
      );
    },
    onError: fail,
  });

  const cancel = useMutation({
    mutationFn: () => api.post<CancelResult>(`/events/${eventId}/cancel`),
    onSuccess: (result) => {
      invalidate(result.event);
      setConfirm(null);
      setActionError(null);
      setNotice(
        result.paidOrdersToRefund > 0
          ? `The event is cancelled and ticket holders were emailed. ${result.paidOrdersToRefund} paid ${
              result.paidOrdersToRefund === 1 ? "order needs" : "orders need"
            } a refund. The Ticket Take It team will process them.`
          : "The event is cancelled. Nobody had paid yet, so there is nothing to refund.",
      );
    },
    onError: fail,
  });

  const remove = useMutation({
    mutationFn: () => api.delete(`/events/${eventId}`),
    onSuccess: () => {
      if (event) invalidate(event);
      navigate("/seller", { replace: true });
    },
    onError: fail,
  });

  if (query.isPending) return <PageSpinner />;

  if (query.isError || !event) {
    const status =
      query.error instanceof ApiRequestError ? query.error.status : 0;

    return status === 403 || status === 404 ? (
      <EmptyState
        icon={<CalendarX2 className="size-6" aria-hidden="true" />}
        title="Event not found"
        text="It doesn't exist, or it belongs to another seller."
        action={
          <Link to="/seller" className={buttonClasses("secondary")}>
            My events
          </Link>
        }
      />
    ) : (
      <Alert>{errorMessage(query.error)}</Alert>
    );
  }

  const status = displayStatus(event);
  const activeTickets = event.ticketTypes.filter((t) => t.isActive).length;
  const isLive =
    event.status === "PUBLISHED" || event.status === "SOLD_OUT";
  const canSubmit =
    event.status === "DRAFT" || event.status === "REJECTED";
  const canDelete =
    event.status === "DRAFT" || event.status === "REJECTED";

  return (
    <div className="space-y-7">
      <Link
        to="/seller"
        className="inline-flex items-center gap-2 text-xs font-bold text-white/45 transition-colors hover:text-[#FF5A1F]"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        BACK TO EVENT PORTFOLIO
      </Link>

      <section className="overflow-hidden rounded-2xl border border-white/10 bg-black">
        <div className="border-b border-white/10 p-5 sm:p-7">
          <div className="flex flex-wrap items-start justify-between gap-5">
            <div className="min-w-0 flex-1">
              <div className="mb-4 flex flex-wrap items-center gap-2">
                <span className="text-[10px] font-black uppercase tracking-[0.2em] text-[#FF5A1F]">
                  ORGANISER WORKSPACE
                </span>
                <Badge tone={status.tone}>{status.label}</Badge>
              </div>

              <h2 className="max-w-3xl wrap-break-word text-2xl font-black tracking-tight text-white sm:text-3xl">
                {event.title}
              </h2>

              <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-white/45">
                <span className="flex items-center gap-2">
                  <CalendarDays
                    className="size-4 text-[#FF5A1F]"
                    aria-hidden="true"
                  />
                  {formatDateTime(event.startsAt)}
                </span>

                <span>{event.venue}, {event.city}</span>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {isLive ? (
                <Link
                  to={`/events/${event.slug}`}
                  className={buttonClasses("secondary", "sm")}
                >
                  <ExternalLink className="size-4" aria-hidden="true" />
                  Public page
                </Link>
              ) : null}

              <DuplicateEventButton event={event} />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 divide-x divide-white/10 sm:grid-cols-3">
          <div className="p-5">
            <p className="text-[10px] font-bold uppercase tracking-widest text-white/35">
              Event status
            </p>
            <p className="mt-2 text-sm font-bold text-white">
              {status.label}
            </p>
          </div>

          <div className="p-5">
            <p className="text-[10px] font-bold uppercase tracking-widest text-white/35">
              Ticket types
            </p>
            <p className="mt-2 text-sm font-bold text-white">
              {event.ticketTypes.length}
            </p>
          </div>

          <div className="col-span-2 border-t border-white/10 p-5 sm:col-span-1 sm:border-t-0">
            <p className="text-[10px] font-bold uppercase tracking-widest text-white/35">
              Active ticket types
            </p>
            <p className="mt-2 text-sm font-bold text-[#FF5A1F]">
              {activeTickets}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 border-t border-white/10 bg-white/2 p-4 sm:p-5">
          {canSubmit ? (
            <Button
              size="sm"
              icon={<Send className="size-4" aria-hidden="true" />}
              loading={submit.isPending}
              onClick={() => submit.mutate()}
            >
              Submit for review
            </Button>
          ) : null}

          {event.status === "PENDING_REVIEW" ? (
            <Button
              size="sm"
              variant="secondary"
              loading={withdraw.isPending}
              onClick={() => withdraw.mutate()}
            >
              Withdraw from review
            </Button>
          ) : null}

          {isLive ? (
            <Button
              size="sm"
              variant="secondary"
              onClick={() => setConfirm("unpublish")}
            >
              Unpublish
            </Button>
          ) : null}

          {canDelete ? (
            <Button
              size="sm"
              variant="ghost"
              icon={<Trash2 className="size-4" aria-hidden="true" />}
              onClick={() => setConfirm("delete")}
            >
              Delete
            </Button>
          ) : null}

          {isLive || event.status === "TAKEN_DOWN" ? (
            <Button
              size="sm"
              variant="danger"
              icon={<XCircle className="size-4" aria-hidden="true" />}
              onClick={() => setConfirm("cancel")}
            >
              Cancel event
            </Button>
          ) : null}
        </div>
      </section>

      <div className="space-y-3 empty:hidden">
        {actionError ? <Alert>{actionError}</Alert> : null}
        {notice ? <Alert variant="success">{notice}</Alert> : null}

        {event.status === "DRAFT" && !notice ? (
          <Alert variant="info">
            {activeTickets === 0
              ? "This event is a draft. Add at least one ticket type, then submit it for review."
              : "This event is a draft and nobody can see it yet. Submit it for review when you are ready. Once an admin approves it, it goes live."}
          </Alert>
        ) : null}

        {event.status === "PENDING_REVIEW" ? (
          <Alert variant="info">
            Waiting for review. Nobody can see this event yet. You can't edit
            it until it is approved, or you withdraw it from review.
          </Alert>
        ) : null}

        {event.status === "REJECTED" ? (
          <Alert>
            <p className="font-semibold">This event was not approved.</p>
            {event.reviewNote ? (
              <p className="mt-1">Reason: {event.reviewNote}</p>
            ) : null}
            <p className="mt-1">
              Fix the problem, then submit it for review again.
            </p>
          </Alert>
        ) : null}

        {event.status === "TAKEN_DOWN" ? (
          <Alert>
            <p className="font-semibold">
              This event was taken down by the Ticket Take It team.
            </p>
            {event.reviewNote ? (
              <p className="mt-1">Reason: {event.reviewNote}</p>
            ) : null}
            <p className="mt-1">
              Ticket sales are paused and the event is hidden. Tickets already
              sold still work. Contact us to have it restored.
            </p>
          </Alert>
        ) : null}

        {event.status === "CANCELLED" && !notice ? (
          <Alert variant="info">This event was cancelled.</Alert>
        ) : null}
      </div>

      <section>
        <div className="mb-3 flex items-center justify-between gap-3">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#FF5A1F]">
              EVENT CONTROL
            </p>
            <h3 className="mt-1 text-lg font-black text-white">
              Manage this event
            </h3>
          </div>
          <span className="text-[10px] font-semibold text-white/30">
            {sections.length} WORK AREAS
          </span>
        </div>

        <nav
          className="flex gap-2 overflow-x-auto border-b border-white/10 pb-3"
          aria-label="Event sections"
        >
          {sections.map((section) => {
            const Icon = section.icon;

            return (
              <NavLink
                key={section.label}
                to={`/seller/events/${event.id}${section.suffix}`}
                end={section.end}
                className={tabClass}
              >
                <Icon className="size-3.5" aria-hidden="true" />
                {section.label}
              </NavLink>
            );
          })}
        </nav>
      </section>

      <div className="min-w-0">
        <Outlet context={{ event }} />
      </div>

      <ConfirmDialog
        open={confirm === "unpublish"}
        title="Unpublish this event?"
        confirmLabel="Unpublish"
        loading={unpublish.isPending}
        onConfirm={() => unpublish.mutate()}
        onCancel={() => setConfirm(null)}
      >
        <p>
          The event disappears from the public site and nobody can buy tickets.
        </p>
        <p>
          It goes back to a draft, and needs approval again before it is live.
          This is only possible while no tickets have been sold.
        </p>
      </ConfirmDialog>

      <ConfirmDialog
        open={confirm === "cancel"}
        title="Cancel this event?"
        confirmLabel="Cancel the event"
        cancelLabel="Keep the event"
        danger
        loading={cancel.isPending}
        onConfirm={() => cancel.mutate()}
        onCancel={() => setConfirm(null)}
      >
        <p>
          Ticket sales stop straight away and every issued ticket stops
          working. This cannot be undone.
        </p>
        <p>
          People who already paid are emailed, and they are owed a refund.
        </p>
      </ConfirmDialog>

      <ConfirmDialog
        open={confirm === "delete"}
        title="Delete this event?"
        confirmLabel="Delete forever"
        danger
        loading={remove.isPending}
        onConfirm={() => remove.mutate()}
        onCancel={() => setConfirm(null)}
      >
        <p>
          The event and its ticket types are removed for good. This cannot be
          undone.
        </p>
      </ConfirmDialog>
    </div>
  );
}

/*
 * END OF FILE: frontend/src/pages/seller/EventManage.tsx
 */