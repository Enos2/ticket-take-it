// ==========================================
// FILE: frontend/src/components/WaitlistPanel.tsx
// PURPOSE: Shown on a sold-out event: join the waitlist, see your place in line, or leave.
// ==========================================
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocation, useNavigate } from "react-router-dom";
import { BellRing } from "lucide-react";
import { api, errorMessage } from "../lib/api";
import { useAuth } from "../lib/authStore";
import { formatTime } from "../lib/format";
import type { MyWaitlistEntry } from "../lib/waitlist";
import Alert from "./ui/Alert";
import Button from "./ui/Button";
import { SelectField } from "./ui/Field";

export default function WaitlistPanel({ eventId, eventSlug }: { eventId: string; eventSlug: string }) {
  const user = useAuth((s) => s.user);
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();

  const [quantity, setQuantity] = useState("1");
  const [error, setError] = useState<string | null>(null);

  const key = ["waitlist", eventId];
  const mine = useQuery({
    queryKey: key,
    queryFn: () => api.get<MyWaitlistEntry | null>(`/events/${eventId}/waitlist/mine`),
    enabled: Boolean(user),
  });

  const join = useMutation({
    mutationFn: () => api.post(`/events/${eventId}/waitlist`, { quantity: Number(quantity) }),
    onSuccess: () => {
      setError(null);
      void queryClient.invalidateQueries({ queryKey: key });
    },
    onError: (err) => {
      setError(errorMessage(err));
      // Tickets may have come back while the page was open.
      void queryClient.invalidateQueries({ queryKey: ["event", eventSlug] });
    },
  });

  const leave = useMutation({
    mutationFn: (entryId: string) => api.delete(`/events/${eventId}/waitlist/${entryId}`),
    onSuccess: () => {
      setError(null);
      void queryClient.invalidateQueries({ queryKey: key });
    },
    onError: (err) => setError(errorMessage(err)),
  });

  if (!user) {
    return (
      <Alert variant="info">
        <p className="font-semibold">This event is sold out.</p>
        <p className="mt-1">Sign in to join the waitlist. We will email you if tickets come back.</p>
        <Button className="mt-3" size="sm" onClick={() => navigate("/login", { state: { from: location.pathname } })}>
          Sign in to join the waitlist
        </Button>
      </Alert>
    );
  }

  const entry = mine.data ?? null;

  if (entry && entry.status === "NOTIFIED") {
    return (
      <Alert variant="success">
        <p className="font-semibold">Tickets are available again.</p>
        <p className="mt-1">
          We emailed you. Buy {entry.expiresAt ? `before ${formatTime(entry.expiresAt)}` : "soon"}, after that the next person in line is told. Refresh this page
          to see the tickets.
        </p>
      </Alert>
    );
  }

  if (entry) {
    return (
      <Alert variant="info">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-semibold">You are on the waitlist.</p>
            <p className="mt-1">
              {entry.position ? `You are number ${entry.position} in line, ` : ""}waiting for {entry.quantity} {entry.quantity === 1 ? "ticket" : "tickets"}. We will email
              you if tickets come back.
            </p>
          </div>
          <Button size="sm" variant="secondary" loading={leave.isPending} onClick={() => leave.mutate(entry.id)}>
            Leave waitlist
          </Button>
        </div>
        {error ? <p className="mt-2 text-xs text-brand">{error}</p> : null}
      </Alert>
    );
  }

  return (
    <div className="space-y-4">
      <Alert variant="info">
        <p className="font-semibold">This event is sold out.</p>
        <p className="mt-1">Join the waitlist and we will email you if tickets come back, for example when someone does not finish paying.</p>
      </Alert>

      {error ? <Alert>{error}</Alert> : null}

      <div className="flex flex-wrap items-end gap-3">
        <div className="w-40">
          <SelectField label="Tickets wanted" value={quantity} onChange={(e) => setQuantity(e.target.value)}>
            {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </SelectField>
        </div>
        <Button icon={<BellRing className="size-4" aria-hidden="true" />} loading={join.isPending || mine.isPending} onClick={() => join.mutate()}>
          Join the waitlist
        </Button>
      </div>
    </div>
  );
}
// ==========================================
// END OF FILE: frontend/src/components/WaitlistPanel.tsx
// ==========================================