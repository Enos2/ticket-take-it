// ==========================================
// FILE: frontend/src/components/QrFullscreen.tsx
// PURPOSE: Shows one ticket's QR code as large as the screen allows, for the gate.
// ==========================================
import { useEffect } from "react";
import { QRCodeSVG } from "qrcode.react";
import { useWakeLock } from "../lib/useWakeLock";

interface Props {
  code: string;
  title: string;
  subtitle: string;
  onClose: () => void;
}

export default function QrFullscreen({ code, title, subtitle, onClose }: Props) {
  useWakeLock();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div role="dialog" aria-modal="true" aria-label="Ticket QR code" className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-white p-6 text-center text-black">
      <p className="text-lg font-bold">{title}</p>
      <p className="text-sm">{subtitle}</p>
      <QRCodeSVG value={code} size={512} level="M" bgColor="#ffffff" fgColor="#0b0b0d" className="h-auto w-full max-w-[min(80vw,60vh)]" />
      <button type="button" autoFocus onClick={onClose} className="rounded-lg border border-black px-6 py-2.5 text-sm font-semibold">
        Close
      </button>
    </div>
  );
}
// ==========================================
// END OF FILE: frontend/src/components/QrFullscreen.tsx
// ==========================================