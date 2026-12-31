// ==========================================
// FILE: frontend/src/components/SellerThread.tsx
// PURPOSE: Messages between an admin and a seller applicant, and the applicant background an admin sees.
// ==========================================
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, errorMessage } from "../lib/api";
import { formatDate, formatDateTime } from "../lib/format";
import Alert from "./ui/Alert";
import Button from "./ui/Button";

interface Message {
  id: string;
  fromAdmin: boolean;
  text: string;
  at: string;
}

interface Background {
  daysOnSite: number;
  joinedAt: string;
  emailVerified: boolean;
  phone: string | null;
  orders: number;
  events: number;
  followers: number;
  kraPin: string | null;
  vatRegistered: boolean;
  payoutMethod: string | null;
  messages: Message[];
}

function Conversation({ path, messages, placeholder }: { path: string; messages: Message[]; placeholder: string }) {
  const queryClient = useQueryClient();
  const [text, setText] = useState("");
  const send = useMutation({
    mutationFn: () => api.post(path, { message: text.trim() }),
    onSuccess: () => {
      setText("");
      void queryClient.invalidateQueries({ queryKey: ["seller-review"] });
    },
  });

  return (
    <div className="space-y-3">
      {messages.map((m) => (
        <div key={m.id} className="rounded-xl border border-line bg-ink p-3 text-sm">
          <p className="text-xs font-semibold text-gold">
            {m.fromAdmin ? "Ticket Take It" : "Applicant"} · {formatDateTime(m.at)}
          </p>
          <p className="mt-1 whitespace-pre-line text-fg">{m.text}</p>
        </div>
      ))}
      {send.isError ? <Alert>{errorMessage(send.error)}</Alert> : null}
      <textarea
        aria-label="Message"
        rows={3}
        maxLength={280}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-lg border border-line bg-ink p-3 text-sm text-fg"
      />
      <Button size="sm" loading={send.isPending} disabled={text.trim().length < 2} onClick={() => send.mutate()}>
        Send
      </Button>
    </div>
  );
}

export function AdminSellerDetails({ sellerId }: { sellerId: string }) {
  const [open, setOpen] = useState(false);
  const query = useQuery({
    queryKey: ["seller-review", sellerId],
    queryFn: () => api.get<Background>(`/seller-review/${sellerId}`),
    enabled: open,
  });
  const d = query.data;

  return (
    <div className="mt-4">
      <Button size="sm" variant="secondary" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        {open ? "Hide details" : "Details and messages"}
      </Button>
      {open && query.isError ? <Alert>{errorMessage(query.error)}</Alert> : null}
      {open && d ? (
        <div className="mt-4 space-y-4">
          <dl className="grid gap-3 text-sm sm:grid-cols-3">
            {[
              ["On the site", `${d.daysOnSite} days (since ${formatDate(d.joinedAt)})`],
              ["Email", d.emailVerified ? "Verified" : "Not verified"],
              ["Phone", d.phone ?? "Not given"],
              ["Orders as a buyer", String(d.orders)],
              ["Events created", String(d.events)],
              ["Followers", String(d.followers)],
              ["KRA PIN", d.kraPin ?? "Not given"],
              ["VAT registered", d.vatRegistered ? "Yes" : "No"],
              ["Payout method", d.payoutMethod ?? "Not set"],
            ].map(([label, value]) => (
              <div key={label}>
                <dt className="text-xs text-muted">{label}</dt>
                <dd className="font-semibold text-fg">{value}</dd>
              </div>
            ))}
          </dl>
          <Conversation path={`/seller-review/${sellerId}`} messages={d.messages} placeholder="Ask for more details, for example the country you operate in" />
        </div>
      ) : null}
    </div>
  );
}

export function ApplicantMessages() {
  const query = useQuery({
    queryKey: ["seller-review", "mine"],
    queryFn: () => api.get<Message[]>("/seller-review/mine"),
    refetchInterval: 60_000,
  });

  return (
    <div className="mt-6 w-full text-left">
      <h2 className="mb-3 font-bold text-fg">Messages about your application</h2>
      <Conversation path="/seller-review/mine" messages={query.data ?? []} placeholder="Reply, or add details about your business" />
    </div>
  );
}
// ==========================================
// END OF FILE: frontend/src/components/SellerThread.tsx
// ==========================================