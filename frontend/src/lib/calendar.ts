// ==========================================
// FILE: frontend/src/lib/calendar.ts
// PURPOSE: Turns an event into a calendar entry: a .ics file (Apple, Outlook and others) or a Google Calendar link.
// ==========================================

export interface CalendarEvent {
  id: string; // keeps the entry the same if it is added twice
  title: string;
  startsAt: string; // ISO date
  endsAt?: string | null; // when missing, the event is taken to last three hours
  location?: string;
  description?: string;
  url?: string;
}

const DEFAULT_LENGTH_MS = 3 * 60 * 60 * 1000;

// The start and end as real dates, or null when the start is not a usable date.
function span(event: CalendarEvent): { start: Date; end: Date } | null {
  const start = new Date(event.startsAt);
  if (Number.isNaN(start.getTime())) return null;

  const end = event.endsAt ? new Date(event.endsAt) : null;
  const usableEnd = end && !Number.isNaN(end.getTime()) && end > start ? end : new Date(start.getTime() + DEFAULT_LENGTH_MS);
  return { start, end: usableEnd };
}

// 20261218T170000Z: calendars turn this into the viewer's own time zone.
const stamp = (date: Date) => date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");

// Commas, semicolons, backslashes and line breaks have a meaning in .ics files, so they are escaped.
const escapeText = (text: string) => text.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");

// A line in an .ics file may be at most 75 bytes. Longer ones continue on the next line, which starts with a space.
function fold(line: string): string[] {
  const encoder = new TextEncoder();
  const lines: string[] = [];
  let current = "";
  let bytes = 0;
  let limit = 75;

  for (const ch of line) {
    const size = encoder.encode(ch).length;
    if (bytes + size > limit) {
      lines.push(current);
      current = " "; // the continuation marker
      bytes = 1;
      limit = 75;
    }
    current += ch;
    bytes += size;
  }
  lines.push(current);
  return lines;
}

// The text of an .ics file for one event, or null when the event has no usable date.
export function buildIcs(event: CalendarEvent, now: Date = new Date()): string | null {
  const when = span(event);
  if (!when) return null;

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Ticket Take It//Tickets//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${event.id}@tickettakeit`,
    `DTSTAMP:${stamp(now)}`,
    `DTSTART:${stamp(when.start)}`,
    `DTEND:${stamp(when.end)}`,
    `SUMMARY:${escapeText(event.title)}`,
    ...(event.location ? [`LOCATION:${escapeText(event.location)}`] : []),
    ...(event.description ? [`DESCRIPTION:${escapeText(event.description)}`] : []),
    ...(event.url ? [`URL:${event.url}`] : []),
    // A reminder the day before.
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    `DESCRIPTION:${escapeText(event.title)}`,
    "TRIGGER:-PT24H",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ];

  return lines.flatMap(fold).join("\r\n") + "\r\n";
}

// A link that opens Google Calendar with the event filled in.
export function googleCalendarUrl(event: CalendarEvent): string | null {
  const when = span(event);
  if (!when) return null;

  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: event.title,
    dates: `${stamp(when.start)}/${stamp(when.end)}`,
  });
  if (event.location) params.set("location", event.location);
  const details = [event.description, event.url].filter(Boolean).join("\n\n");
  if (details) params.set("details", details);

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

// A safe file name such as "afrobeats-night.ics".
export function icsFileName(title: string): string {
  const slug = title
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50);
  return `${slug || "event"}.ics`;
}
// ==========================================
// END OF FILE: frontend/src/lib/calendar.ts
// ==========================================