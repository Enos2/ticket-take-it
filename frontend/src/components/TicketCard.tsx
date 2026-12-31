// ==========================================
// FILE: frontend/src/components/TicketCard.tsx
// PURPOSE: One ticket, styled like a ticket stub with the event picture: QR code, seat, directions, PDF download and Add to calendar.
// ==========================================
import { useState } from "react";
import type { ReactNode } from "react";
import { QRCodeSVG } from "qrcode.react";
import { CalendarDays, MapPin, Ticket } from "lucide-react";
import { cx } from "../lib/cx";
import { formatDateTime } from "../lib/format";
import { TICKET_STATUS_LABEL } from "../lib/orders";
import type { TicketStatus } from "../lib/types";
import AddToCalendar from "./AddToCalendar";
import DownloadTicketButton from "./DownloadTicketButton";
import QrFullscreen from "./QrFullscreen";
import TicketBanner from "./TicketBanner";
import Badge from "./ui/Badge";
import Card from "./ui/Card";

interface TicketCardProps {
  ticketId: string;
  code: string; // the secret that goes in the QR code
  status: TicketStatus;
  ticketName: string;
  eventTitle: string;
  startsAt?: string;
  endsAt?: string; // when missing, the calendar entry lasts three hours
  venue?: string;
  seat?: string; // for example "Floor · Row A · Seat 3"
  orderReference?: string;
  usedAt?: string | null;
  footer?: ReactNode; // actions under the ticket, such as Transfer
}

export default function TicketCard({
  ticketId,
  code,
  status,
  ticketName,
  eventTitle,
  startsAt,
  endsAt,
  venue,
  seat,
  orderReference,
  usedAt,
  footer,
}: TicketCardProps) {
  const [enlarged, setEnlarged] = useState(false);

  return (
    <Card className="overflow-hidden">
      <div className={cx("h-1.5", status === "VALID" ? "bg-linear-to-r from-brand via-gold to-brand" : "bg-line")} aria-hidden="true" />
      <TicketBanner ticketId={ticketId} />
      <div className="flex flex-col sm:flex-row">
        <div className="flex-1 p-5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={status === "VALID" ? "ok" : "neutral"}>{TICKET_STATUS_LABEL[status]}</Badge>
            <span className="text-xs text-muted">Ticket {ticketId.slice(-6).toUpperCase()}</span>
          </div>

          <h3 className="mt-3 text-2xl leading-tight font-extrabold text-fg">{eventTitle}</h3>
          <p className="mt-1 text-sm font-bold tracking-widest text-gold uppercase">{ticketName}</p>

          <ul className="mt-3 space-y-1.5 text-sm text-muted">
            {startsAt ? (
              <li className="flex items-start gap-2">
                <CalendarDays className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden="true" />
                <span>{formatDateTime(startsAt)}</span>
              </li>
            ) : null}
            {venue ? (
              <li className="flex items-start gap-2">
                <MapPin className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden="true" />
                <span>
                  {venue}{" "}
                  {status === "VALID" ? (
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(venue)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="font-medium text-gold underline"
                    >
                      Get directions
                    </a>
                  ) : null}
                </span>
              </li>
            ) : null}
            {seat ? (
              <li className="flex items-start gap-2">
                <Ticket className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden="true" />
                <span className="font-semibold text-fg">{seat}</span>
              </li>
            ) : null}
          </ul>

          {startsAt && status === "VALID" ? (
            <div className="mt-4">
              <AddToCalendar
                event={{
                  id: ticketId,
                  title: eventTitle,
                  startsAt,
                  endsAt,
                  location: venue,
                  description: `${ticketName}${seat ? `, ${seat}` : ""}. Show your QR code at the entrance.`,
                }}
              />
            </div>
          ) : null}

          {orderReference ? <p className="mt-3 text-xs text-muted">Order {orderReference}</p> : null}
        </div>

        <div className="relative flex flex-col items-center justify-center gap-2 border-t-2 border-dashed border-line bg-ink p-5 sm:w-60 sm:border-t-0 sm:border-l-2">
          {/* the two notches where a paper ticket would tear */}
          <span className="absolute -top-3 -left-3 size-6 rounded-full bg-ink" aria-hidden="true" />
          <span className="absolute -top-3 -right-3 size-6 rounded-full bg-ink sm:top-auto sm:right-auto sm:-bottom-3 sm:-left-3" aria-hidden="true" />

          {status === "VOID" ? (
            <p className="max-w-40 text-center text-sm text-muted">This ticket is no longer valid.</p>
          ) : (
            <>
              {/* QR codes need a light background to scan reliably */}
              <button
                type="button"
                disabled={status !== "VALID"}
                onClick={() => setEnlarged(true)}
                aria-label="Show QR code full screen"
                className={cx("rounded-lg bg-white p-3", status === "USED" && "opacity-30")}
              >
                <QRCodeSVG value={code} size={148} level="M" bgColor="#ffffff" fgColor="#0b0b0d" />
              </button>
              <p className="text-center text-xs text-muted">
                {status === "USED"
                  ? `Used${usedAt ? ` on ${formatDateTime(usedAt)}` : ""}`
                  : "Tap the code to enlarge it. It works once."}
              </p>
              {status === "VALID" ? (
                <DownloadTicketButton path={`/tickets/${ticketId}/pdf`} fileName={`ticket-${ticketId.slice(-6).toUpperCase()}.pdf`} label="Download PDF" />
              ) : null}
            </>
          )}
        </div>
      </div>

      {footer ? <div className="border-t border-line px-5 py-4">{footer}</div> : null}

      {enlarged && status === "VALID" ? (
        <QrFullscreen code={code} title={eventTitle} subtitle={seat ? `${ticketName} · ${seat}` : ticketName} onClose={() => setEnlarged(false)} />
      ) : null}
    </Card>
  );
}
// ==========================================
// END OF FILE: frontend/src/components/TicketCard.tsx
// ==========================================