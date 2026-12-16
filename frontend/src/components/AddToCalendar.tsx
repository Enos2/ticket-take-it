// ==========================================
// FILE: frontend/src/components/AddToCalendar.tsx
// PURPOSE: A small menu that adds an event to Google Calendar, or downloads an .ics file for Apple, Outlook and other calendars.
// ==========================================
import { useEffect, useRef, useState } from "react";
import { CalendarPlus } from "lucide-react";
import { buildIcs, googleCalendarUrl, icsFileName } from "../lib/calendar";
import type { CalendarEvent } from "../lib/calendar";

const itemClass =
  "block w-full px-4 py-2.5 text-left text-sm text-fg transition-colors hover:bg-panel-2 focus-visible:bg-panel-2 focus-visible:outline-none";

export default function AddToCalendar({ event }: { event: CalendarEvent }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  // Close when the person clicks elsewhere or presses Esc.
  useEffect(() => {
    if (!open) return;
    function onClick(e: MouseEvent) {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const google = googleCalendarUrl(event);
  const ics = buildIcs(event);

  // Without a usable date there is nothing to add.
  if (!google || !ics) return null;

  function download() {
    const file = buildIcs(event);
    if (!file) return;
    const url = URL.createObjectURL(new Blob([file], { type: "text/calendar;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = icsFileName(event.title);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setOpen(false);
  }

  return (
    <div ref={box} className="relative inline-block">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center gap-2 rounded-lg border border-line px-3 py-2 text-sm font-semibold text-fg transition-colors hover:border-gold hover:text-gold"
      >
        <CalendarPlus className="size-4" aria-hidden="true" />
        Add to calendar
      </button>

      {open ? (
        <div role="menu" className="absolute left-0 z-20 mt-2 w-64 overflow-hidden rounded-lg border border-line bg-panel shadow-xl">
          <a role="menuitem" href={google} target="_blank" rel="noopener noreferrer" className={itemClass} onClick={() => setOpen(false)}>
            Google Calendar
          </a>
          <button type="button" role="menuitem" className={itemClass} onClick={download}>
            Apple, Outlook or other (.ics file)
          </button>
        </div>
      ) : null}
    </div>
  );
}
// ==========================================
// END OF FILE: frontend/src/components/AddToCalendar.tsx
// ==========================================