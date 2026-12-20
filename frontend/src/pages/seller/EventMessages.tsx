// ==========================================
// FILE: frontend/src/pages/seller/EventMessages.tsx
// PURPOSE: Write one message to everyone who holds a ticket to the event, for example about a change of venue or time, and see what was sent before.
// ==========================================
import { useState } from "react";
import type { FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Mail, Send } from "lucide-react";
import Alert from "../../components/ui/Alert";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import EmptyState from "../../components/ui/EmptyState";
import { Field, TextAreaField } from "../../components/ui/Field";
import { PageSpinner } from "../../components/ui/Spinner";
import { api, errorMessage } from "../../lib/api";
import { formatDateTime } from "../../lib/format";
import { MAX_BODY, MAX_SUBJECT } from "../../lib/messages";
import type { MessageAudience, MessageHistory, SendMessagePayload, SendMessageResult } from "../../lib/messages";
import { useManagedEvent } from "../../lib/useManagedEvent";
import { useTitle } from "../../lib/useTitle";

export default function EventMessages() {
  const { event } = useManagedEvent();
  useTitle(`${event.title} · Messages`);

  const queryClient = useQueryClient();
  const historyKey = ["event-messages", event.id];
  const audienceKey = ["event-audience", event.id];

  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const history = useQuery({ queryKey: historyKey, queryFn: () => api.get<MessageHistory>(`/events/${event.id}/messages`) });
  const audience = useQuery({ queryKey: audienceKey, queryFn: () => api.get<MessageAudience>(`/events/${event.id}/messages/audience`) });

  const send = useMutation({
    mutationFn: (payload: SendMessagePayload) => api.post<SendMessageResult>(`/events/${event.id}/messages`, payload),
    onSuccess: (result) => {
      setConfirming(false);
      setError(null);
      if (result.test) {
        setNotice(
          result.delivered
            ? "A test email was sent to your own address. Check your inbox to see how it looks."
            : "The test email could not be sent. Check that email sending is set up for this site."
        );
        return;
      }
      setSubject("");
      setBody("");
      setNotice(`Sent to ${result.recipientCount} ${result.recipientCount === 1 ? "person" : "people"}. The emails go out over the next few minutes.`);
      void queryClient.invalidateQueries({ queryKey: historyKey });
    },
    onError: (err) => {
      setConfirming(false);
      setNotice(null);
      setError(errorMessage(err));
    },
  });

  if (history.isPending || audience.isPending) return <PageSpinner />;

  if (history.isError || audience.isError) {
    return (
      <div className="space-y-4">
        <Alert>{errorMessage(history.error ?? audience.error)}</Alert>
        <Button
          variant="secondary"
          onClick={() => {
            void history.refetch();
            void audience.refetch();
          }}
        >
          Try again
        </Button>
      </div>
    );
  }

  const people = audience.data.count;
  const { items, left, perDay } = history.data;
  const onSale = event.status === "PUBLISHED" || event.status === "SOLD_OUT" || event.status === "COMPLETED";
  const subjectOk = subject.trim().length >= 3;
  const bodyOk = body.trim().length >= 10;
  const ready = subjectOk && bodyOk;

  function submit(e: FormEvent) {
    e.preventDefault();
    setNotice(null);
    setError(null);
    if (ready && people > 0 && left > 0) setConfirming(true);
  }

  return (
    <div className="space-y-8">
      <div>
        <h3 className="text-lg font-bold text-fg">Message your attendees</h3>
        <p className="text-sm text-muted">
          Send one email to everyone who holds a ticket, for example if the venue, the time or the entry rules change. Each person gets it once, however many tickets they hold.
        </p>
      </div>

      {!onSale ? <Alert variant="info">You can message ticket holders once the event is on sale.</Alert> : null}
      {error ? <Alert>{error}</Alert> : null}
      {notice ? <Alert variant="success">{notice}</Alert> : null}

      <Card className="p-6">
        <form onSubmit={submit} className="space-y-5" noValidate>
          <p className="text-sm text-muted">
            <span className="font-semibold text-fg">{people}</span> {people === 1 ? "person holds" : "people hold"} a ticket to this event.{" "}
            {left} of {perDay} messages left in the next 24 hours.
          </p>

          <Field label="Subject" value={subject} maxLength={MAX_SUBJECT} onChange={(e) => setSubject(e.target.value)} placeholder="Change of venue" />

          <TextAreaField
            label="Message"
            rows={7}
            value={body}
            maxLength={MAX_BODY}
            onChange={(e) => setBody(e.target.value)}
            hint={`${body.length} / ${MAX_BODY}. Plain text only: links and formatting are not sent as clickable, so people can trust the email.`}
          />

          <div className="flex flex-wrap gap-3">
            <Button
              type="button"
              variant="secondary"
              loading={send.isPending && send.variables?.testOnly === true}
              disabled={!ready || !onSale}
              onClick={() => {
                setNotice(null);
                setError(null);
                send.mutate({ subject: subject.trim(), body: body.trim(), testOnly: true });
              }}
            >
              Send me a test
            </Button>
            <Button type="submit" icon={<Send className="size-4" aria-hidden="true" />} disabled={!ready || !onSale || people === 0 || left === 0}>
              Send to {people} {people === 1 ? "person" : "people"}
            </Button>
          </div>
        </form>
      </Card>

      <section>
        <h3 className="mb-3 text-sm font-semibold tracking-widest text-gold uppercase">Sent messages</h3>
        {items.length === 0 ? (
          <EmptyState icon={<Mail className="size-6" aria-hidden="true" />} title="Nothing sent yet" text="Messages you send to ticket holders are kept here." />
        ) : (
          <ul className="space-y-3">
            {items.map((m) => (
              <li key={m.id}>
                <Card className="p-5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <p className="font-semibold text-fg">{m.subject}</p>
                    <p className="text-xs text-muted">
                      {formatDateTime(m.createdAt)} · {m.recipientCount} {m.recipientCount === 1 ? "person" : "people"}
                    </p>
                  </div>
                  <p className="mt-2 text-sm whitespace-pre-line text-muted">{m.body}</p>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </section>

      <ConfirmDialog
        open={confirming}
        title={`Send this to ${people} ${people === 1 ? "person" : "people"}?`}
        confirmLabel="Send message"
        loading={send.isPending && send.variables?.testOnly === false}
        onConfirm={() => send.mutate({ subject: subject.trim(), body: body.trim(), testOnly: false })}
        onCancel={() => setConfirming(false)}
      >
        <p className="font-semibold text-fg">{subject.trim()}</p>
        <p className="mt-1 whitespace-pre-line">{body.trim()}</p>
        <p className="pt-2">An email cannot be taken back once it is sent. Use &quot;Send me a test&quot; first if you want to see how it looks.</p>
      </ConfirmDialog>
    </div>
  );
}
// ==========================================
// END OF FILE: frontend/src/pages/seller/EventMessages.tsx
// ==========================================