// ==========================================
// FILE: frontend/src/components/RefundPanel.tsx
// PURPOSE: On a paid order: cancel and refund straight away when the organiser allows it, or ask the organiser for a refund.
// ==========================================
import { useState } from "react";
import type { FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, errorMessage } from "../lib/api";
import { formatDateTime } from "../lib/format";
import type { RefundOptions, RequestRefundResult } from "../lib/refunds";
import Alert from "./ui/Alert";
import Button from "./ui/Button";
import Card from "./ui/Card";
import ConfirmDialog from "./ui/ConfirmDialog";
import { TextAreaField } from "./ui/Field";

interface RefundPanelProps {
  orderId: string;
  enabled: boolean; // only paid orders can be refunded
  total: string; // for example "KES 3,000", already formatted
}

export default function RefundPanel({ orderId, enabled, total }: RefundPanelProps) {
  const queryClient = useQueryClient();

  const [confirming, setConfirming] = useState(false);
  const [asking, setAsking] = useState(false);
  const [reason, setReason] = useState("");
  const [showErrors, setShowErrors] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const query = useQuery({
    queryKey: ["refund-options", orderId],
    queryFn: () => api.get<RefundOptions>(`/refunds/orders/${orderId}`),
    enabled,
  });

  function refresh() {
    void queryClient.invalidateQueries({ queryKey: ["refund-options", orderId] });
    void queryClient.invalidateQueries({ queryKey: ["order", orderId] });
    void queryClient.invalidateQueries({ queryKey: ["my-orders"] });
    void queryClient.invalidateQueries({ queryKey: ["my-tickets"] });
  }

  const send = useMutation({
    mutationFn: (text: string | undefined) => api.post<RequestRefundResult>(`/refunds/orders/${orderId}/request`, { reason: text }),
    onSuccess: (result) => {
      setConfirming(false);
      setAsking(false);
      setError(null);
      setReason("");
      setShowErrors(false);
      setNotice(
        result.mode === "REQUESTED"
          ? "Your request was sent to the organiser. We will email you when they answer."
          : result.manualRefundRequired
            ? "Your order is cancelled. Our team will send your money back by hand, which can take a few working days."
            : "Your order is cancelled and your refund has started. The money goes back to the way you paid, usually within a few working days."
      );
      refresh();
    },
    onError: (err) => {
      setConfirming(false);
      setError(errorMessage(err));
      refresh();
    },
  });

  const withdraw = useMutation({
    mutationFn: (requestId: string) => api.delete(`/refunds/requests/${requestId}`),
    onSuccess: () => {
      setError(null);
      setNotice("Your request was withdrawn.");
      refresh();
    },
    onError: (err) => {
      setError(errorMessage(err));
      refresh();
    },
  });

  if (!enabled || !query.data) return null;

  const { verdict, request } = query.data;
  const reasonOk = reason.trim().length >= 5;

  function submitRequest(e: FormEvent) {
    e.preventDefault();
    if (!reasonOk) {
      setShowErrors(true);
      return;
    }
    setError(null);
    send.mutate(reason.trim());
  }

  const waiting = request?.status === "PENDING";

  return (
    <Card className="mt-6 p-6">
      <h3 className="text-lg font-bold text-fg">Need your money back?</h3>

      <div className="mt-3 space-y-3">
        {error ? <Alert>{error}</Alert> : null}
        {notice ? <Alert variant="success">{notice}</Alert> : null}

        {/* a request that is still waiting */}
        {waiting && request ? (
          <div className="rounded-lg bg-ink p-4 text-sm">
            <p className="font-semibold text-fg">You asked the organiser for a refund. They have not answered yet.</p>
            <p className="mt-1 text-muted">Your reason: "{request.reason}"</p>
            <Button size="sm" variant="ghost" className="mt-3" loading={withdraw.isPending} onClick={() => withdraw.mutate(request.id)}>
              Withdraw my request
            </Button>
          </div>
        ) : null}

        {/* the organiser said no */}
        {request?.status === "DECLINED" ? (
          <Alert variant="info">
            <p className="font-semibold">The organiser declined your last request.</p>
            {request.decisionNote ? <p className="mt-1">Their note: "{request.decisionNote}"</p> : null}
          </Alert>
        ) : null}

        {/* the organiser allows an instant refund */}
        {!waiting && verdict.mode === "AUTOMATIC" ? (
          <>
            <p className="text-sm text-muted">
              The organiser lets you cancel this order and get your money back until{" "}
              <span className="font-semibold text-fg">{formatDateTime(verdict.deadline)}</span>.
            </p>
            <Button variant="secondary" onClick={() => setConfirming(true)}>
              Cancel and refund
            </Button>
          </>
        ) : null}

        {/* the buyer can ask the organiser */}
        {!waiting && verdict.mode === "REQUEST" ? (
          asking ? (
            <form onSubmit={submitRequest} className="space-y-4" noValidate>
              <TextAreaField
                label="Why do you need a refund?"
                rows={4}
                maxLength={500}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                error={showErrors && !reasonOk ? "Tell the organiser why, in at least 5 characters" : undefined}
                hint="The organiser reads this and decides. Your tickets stay valid until they say yes."
                autoFocus
              />
              <div className="flex flex-wrap gap-3">
                <Button type="submit" loading={send.isPending}>
                  Send request
                </Button>
                <Button
                  variant="ghost"
                  disabled={send.isPending}
                  onClick={() => {
                    setAsking(false);
                    setShowErrors(false);
                  }}
                >
                  Cancel
                </Button>
              </div>
            </form>
          ) : (
            <>
              <p className="text-sm text-muted">{verdict.reason}</p>
              <Button variant="secondary" onClick={() => setAsking(true)}>
                Request a refund
              </Button>
            </>
          )
        ) : null}

        {/* not possible */}
        {!waiting && verdict.mode === "NONE" ? <p className="text-sm text-muted">{verdict.reason}</p> : null}
      </div>

      <ConfirmDialog
        open={confirming}
        title="Cancel this order and refund it?"
        confirmLabel="Yes, cancel and refund"
        cancelLabel="Keep my tickets"
        danger
        loading={send.isPending}
        onConfirm={() => send.mutate(undefined)}
        onCancel={() => setConfirming(false)}
      >
        <p>All the tickets in this order stop working straight away, and {total} goes back to the way you paid.</p>
        <p>This cannot be undone.</p>
      </ConfirmDialog>
    </Card>
  );
}
// ==========================================
// END OF FILE: frontend/src/components/RefundPanel.tsx
// ==========================================