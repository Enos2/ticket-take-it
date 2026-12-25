// ==========================================
// FILE: frontend/src/components/seller/PhotoUpload.tsx
// PURPOSE: Uploads a photo from the organiser's device and returns its web address.
// ==========================================
import { useState } from "react";
import type { ChangeEvent } from "react";
import Alert from "../ui/Alert";
import { api, errorMessage } from "../../lib/api";

const MAX_BYTES = 5 * 1024 * 1024;

interface SignedUpload {
  uploadUrl: string;
  fields: Record<string, string>;
}

interface Props {
  eventId: string;
  disabled?: boolean;
  onUploaded: (url: string) => void;
}

export default function PhotoUpload({ eventId, disabled, onUploaded }: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleChange(e: ChangeEvent<HTMLInputElement>) {
    const input = e.target;
    const file = input.files?.[0];
    if (!file) return;
    setError(null);

    if (file.size > MAX_BYTES) {
      setError("Choose a photo smaller than 5 MB");
      input.value = "";
      return;
    }

    setBusy(true);
    try {
      const signed = await api.post<SignedUpload>(`/events/${eventId}/media/upload-signature`, {});
      const body = new FormData();
      Object.entries(signed.fields).forEach(([name, value]) => body.append(name, value));
      body.append("file", file);

      const res = await fetch(signed.uploadUrl, { method: "POST", body });
      if (!res.ok) throw new Error("The upload failed. Try again.");
      const json = (await res.json()) as { secure_url: string };
      onUploaded(json.secure_url);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
      input.value = "";
    }
  }

  return (
    <div className="space-y-2">
      {error ? <Alert>{error}</Alert> : null}
      <label className="block text-sm text-muted">
        Or upload from your device
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          disabled={disabled || busy}
          onChange={(e) => void handleChange(e)}
          className="mt-2 block w-full text-sm text-fg"
        />
      </label>
      {busy ? <p className="text-sm text-gold" role="status">Uploading...</p> : null}
    </div>
  );
}
// ==========================================
// END OF FILE: frontend/src/components/seller/PhotoUpload.tsx
// ==========================================