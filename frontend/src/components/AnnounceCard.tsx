// ==========================================
// FILE: frontend/src/components/AnnounceCard.tsx
// PURPOSE: A ready-made message an organiser can copy or send to promote an event.
// ==========================================
import { useState } from "react";
import { formatDateTime } from "../lib/format";
import Button from "./ui/Button";
import Card from "./ui/Card";

interface Props {
  title: string;
  startsAt: string;
  venue: string;
  city: string;
  slug: string;
}

export default function AnnounceCard({ title, startsAt, venue, city, slug }: Props) {
  const [text, setText] = useState(
    () => `${title}\n${formatDateTime(startsAt)}\n${venue}, ${city}\n\nGet your tickets: ${window.location.origin}/events/${slug}`
  );
  const [copied, setCopied] = useState(false);

  return (
    <Card className="p-5">
      <h3 className="font-semibold text-fg">Announce your event</h3>
      <p className="mt-1 text-xs text-muted">Change the wording if you like, then copy it or send it.</p>
      <textarea
        aria-label="Announcement message"
        rows={6}
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          setCopied(false);
        }}
        className="mt-3 w-full rounded-lg border border-line bg-ink p-3 text-sm text-fg"
      />
      <div className="mt-3 flex flex-wrap items-center gap-4">
        <Button
          size="sm"
          variant="secondary"
          onClick={() => {
            navigator.clipboard
              .writeText(text)
              .then(() => setCopied(true))
              .catch(() => setCopied(false));
          }}
        >
          {copied ? "Copied" : "Copy message"}
        </Button>
        <a className="text-sm font-semibold text-gold underline" href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer">
          Send on WhatsApp
        </a>
      </div>
    </Card>
  );
}
// ==========================================
// END OF FILE: frontend/src/components/AnnounceCard.tsx
// ==========================================