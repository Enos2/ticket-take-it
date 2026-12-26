// ==========================================
// FILE: frontend/src/components/ReportEvent.tsx
// PURPOSE: A quiet "Report this event" link under an event page, for signed-in people.
// ==========================================
import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { api, errorMessage } from "../lib/api";
import { useAuth } from "../lib/authStore";
import Alert from "./ui/Alert";
import Button from "./ui/Button";

export default function ReportEvent({ slug }: { slug: string }) {
  const user = useAuth((s) => s.user);
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");

  const send = useMutation({
    mutationFn: () => api.post("/reports/event", { slug, reason: reason.trim() }),
  });

  if (!user) return null;

  return (
    <div className="mx-auto mt-10 w-full max-w-6xl px-4 sm:px-6">
      {send.isSuccess ? (
        <Alert variant="success">Thank you. Our team will look at this event.</Alert>
      ) : !open ? (
        <button type="button" className="text-sm text-muted underline hover:text-fg" onClick={() => setOpen(true)}>
          Report this event
        </button>
      ) : (
        <div className="max-w-xl space-y-3">
          {send.isError ? <Alert>{errorMessage(send.error)}</Alert> : null}
          <textarea
            aria-label="What is wrong with this event?"
            rows={3}
            maxLength={1000}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="What is wrong with this event?"
            className="w-full rounded-lg border border-line bg-ink p-3 text-sm text-fg"
          />
          <div className="flex gap-3">
            <Button size="sm" loading={send.isPending} disabled={reason.trim().length < 10} onClick={() => send.mutate()}>
              Send report
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
// ==========================================
// END OF FILE: frontend/src/components/ReportEvent.tsx
// ==========================================