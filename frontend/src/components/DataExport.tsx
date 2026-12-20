// ==========================================
// FILE: frontend/src/components/DataExport.tsx
// PURPOSE: Lets a person download a copy of everything Ticket Take It holds about them, as a file.
// ==========================================
import { useState } from "react";
import type { FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { Download } from "lucide-react";
import { api, errorMessage } from "../lib/api";
import { saveBlob } from "../lib/download";
import Alert from "./ui/Alert";
import Button from "./ui/Button";
import Card from "./ui/Card";
import { PasswordField } from "./ui/Field";

export default function DataExport() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const download = useMutation({
    mutationFn: (value: string) => api.post<unknown>("/privacy/export", { password: value }),
    onSuccess: (data) => {
      const day = new Date().toISOString().slice(0, 10);
      saveBlob(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }), `ticket-take-it-my-data-${day}.json`);
      setPassword(""); // the password is not kept on screen once it has been used
      setError(null);
      setDone(true);
    },
    onError: (err) => {
      setDone(false);
      setError(errorMessage(err));
    },
  });

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!password) {
      setError("Enter your password to confirm it is you.");
      return;
    }
    setError(null);
    setDone(false);
    download.mutate(password);
  }

  return (
    <Card className="p-6">
      <h2 className="text-lg font-bold text-fg">Download your data</h2>
      <p className="mt-1 text-sm text-muted">
        Get a copy of what we hold about you: your details, orders, tickets, refunds, saved events and reviews. It is a single file that opens in any text editor. Your password,
        sign-in tokens and ticket QR codes are not in it, so it is safe to keep.
      </p>

      <form onSubmit={submit} className="mt-5 max-w-sm space-y-4" noValidate>
        {error ? <Alert>{error}</Alert> : null}
        {done ? <Alert variant="success">Your file was downloaded. Check your downloads folder.</Alert> : null}

        <PasswordField label="Your password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />

        <Button type="submit" variant="secondary" icon={<Download className="size-4" aria-hidden="true" />} loading={download.isPending}>
          Download my data
        </Button>
      </form>
    </Card>
  );
}
// ==========================================
// END OF FILE: frontend/src/components/DataExport.tsx
// ==========================================