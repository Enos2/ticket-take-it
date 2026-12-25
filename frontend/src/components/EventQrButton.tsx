// ==========================================
// FILE: frontend/src/components/EventQrButton.tsx
// PURPOSE: Shows a QR code that opens the event page, and saves it for posters.
// ==========================================
import { useRef, useState } from "react";
import { QrCode } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";

export default function EventQrButton({ url, title }: { url: string; title: string }) {
  const [open, setOpen] = useState(false);
  const holder = useRef<HTMLDivElement>(null);

  function download() {
    const svg = holder.current?.querySelector("svg");
    if (!svg) return;
    const blob = new Blob([new XMLSerializer().serializeToString(svg)], { type: "image/svg+xml" });
    const href = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = href;
    link.download = `${title.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}-qr.svg`;
    document.body.append(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(href);
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="inline-flex h-9 items-center gap-2 rounded-lg border border-line bg-panel px-3 text-sm font-semibold text-fg transition-colors hover:border-gold"
      >
        <QrCode className="size-4" aria-hidden="true" />
        QR code
      </button>

      {open ? (
        <div className="absolute top-11 left-0 z-20 w-56 rounded-xl border border-line bg-panel p-3 shadow-2xl">
          <div ref={holder} className="flex justify-center rounded-lg bg-white p-2">
            <QRCodeSVG value={url} size={184} level="M" marginSize={2} />
          </div>
          <button type="button" onClick={download} className="mt-2 w-full text-sm font-semibold text-gold underline">
            Download for posters
          </button>
        </div>
      ) : null}
    </div>
  );
}
// ==========================================
// END OF FILE: frontend/src/components/EventQrButton.tsx
// ==========================================