// ==========================================
// FILE: frontend/src/components/ContactOrganizer.tsx
// PURPOSE: A box for sending an organiser a question, with common questions one tap away.
// ==========================================
import { useState } from "react";
import type { FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { Link, useLocation } from "react-router-dom";
import { api, errorMessage } from "../lib/api";
import { useAuth } from "../lib/authStore";
import Alert from "./ui/Alert";
import Button from "./ui/Button";
import Card from "./ui/Card";

const QUICK = ["Is there parking at the venue?", "What time do doors open?", "Is there an age limit?", "Is the venue wheelchair accessible?"];

export default function ContactOrganizer({ sellerId, name }: { sellerId: string; name: string }) {
  const user = useAuth((s) => s.user);
  const location = useLocation();
  const [message, setMessage] = useState("");

  const send = useMutation({
    mutationFn: () => api.post(`/organizers/${sellerId}/contact`, { message: message.trim() }),
    onSuccess: () => setMessage(""),
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    send.mutate();
  }

  return (
    <Card className="mt-6 p-6">
      <h2 className="font-bold text-fg">Ask {name} a question</h2>

      {!user ? (
        <p className="mt-2 text-sm text-muted">
          <Link to="/login" state={{ from: location.pathname }} className="font-semibold text-gold underline">
            Sign in
          </Link>{" "}
          to send a message.
        </p>
      ) : (
        <form onSubmit={onSubmit} className="mt-3 space-y-3">
          {send.isError ? <Alert>{errorMessage(send.error)}</Alert> : null}
          {send.isSuccess ? <Alert variant="success">Message sent. The organizer will reply by email.</Alert> : null}
          <div className="flex flex-wrap gap-2">
            {QUICK.map((question) => (
              <button
                key={question}
                type="button"
                className="rounded-full border border-line px-3 py-1 text-xs text-muted transition-colors hover:border-gold hover:text-fg"
                onClick={() => setMessage((m) => (m.trim() ? `${m.trim()} ${question}` : question).slice(0, 1000))}
              >
                {question}
              </button>
            ))}
          </div>
          <textarea
            aria-label="Your message"
            rows={4}
            maxLength={1000}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="For example: is there parking at the venue?"
            className="w-full rounded-lg border border-line bg-ink p-3 text-sm text-fg"
          />
          <p className="text-xs text-muted">
            Your name and email address are shared with the organizer so they can reply. {message.length}/1000
          </p>
          <Button type="submit" loading={send.isPending} disabled={message.trim().length < 10}>
            Send message
          </Button>
        </form>
      )}
    </Card>
  );
}
// ==========================================
// END OF FILE: frontend/src/components/ContactOrganizer.tsx
// ==========================================