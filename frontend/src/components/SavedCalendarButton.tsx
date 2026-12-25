// ==========================================
// FILE: frontend/src/components/SavedCalendarButton.tsx
// PURPOSE: Downloads several events as one calendar file.
// ==========================================
import { buildIcs } from "../lib/calendar";
import type { EventSummary } from "../lib/types";
import Button from "./ui/Button";

// Each single-event file holds one VEVENT block. They are joined under one calendar.
function combine(events: EventSummary[]): string {
  const blocks = events.flatMap((e) => {
    const ics = buildIcs({
      id: e.id,
      title: e.title,
      startsAt: e.startsAt,
      endsAt: e.endsAt,
      location: `${e.venue}, ${e.city}`,
      url: `${window.location.origin}/events/${e.slug}`,
    });
    const block = ics?.match(/BEGIN:VEVENT[\s\S]*END:VEVENT/);
    return block ? [block[0]] : [];
  });
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Ticket Take It//Saved//EN", ...blocks, "END:VCALENDAR", ""].join("\r\n");
}

export default function SavedCalendarButton({ events }: { events: EventSummary[] }) {
  if (events.length === 0) return null;

  function download() {
    const href = URL.createObjectURL(new Blob([combine(events)], { type: "text/calendar;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = href;
    link.download = "saved-events.ics";
    document.body.append(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(href);
  }

  return (
    <Button size="sm" variant="secondary" onClick={download}>
      Add all to calendar
    </Button>
  );
}
// ==========================================
// END OF FILE: frontend/src/components/SavedCalendarButton.tsx
// ==========================================