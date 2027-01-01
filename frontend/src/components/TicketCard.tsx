
/*
 * PROJECT: Ticket Take It
 * PATH: frontend/src/components/TicketCard.tsx
 * STATUS: PURE CONTRAST TICKET DESIGN
 * PURPOSE: Display an individual event ticket and its entrance QR code.
 * DETAILED EXPLANATION:
 * - Uses solid black, white and electric orange styling.
 * - Keeps the ticket information and perforated ticket-stub layout.
 * - Preserves QR code generation and fullscreen enlargement.
 * - Preserves ticket status, seat, event date, directions and calendar actions.
 * - Preserves PDF download and optional transfer/resale footer controls.
 * - Keeps a white QR background for reliable scanning.
 */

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
  code: string;
  status: TicketStatus;
  ticketName: string;
  eventTitle: string;
  startsAt?: string;
  endsAt?: string;
  venue?: string;
  seat?: string;
  orderReference?: string;
  usedAt?: string | null;
  footer?: ReactNode;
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

  const isValid = status === "VALID";
  const isUsed = status === "USED";
  const isVoid = status === "VOID";

  return (
    <Card className="overflow-hidden rounded-none border-line bg-black shadow-none">
      <div
        className={cx(
          "h-1.5 w-full",
          isValid ? "bg-brand" : "bg-line",
        )}
        aria-hidden="true"
      />

      <TicketBanner ticketId={ticketId} />

      <div className="flex flex-col sm:flex-row">
        <div className="min-w-0 flex-1 p-5 sm:p-7">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={isValid ? "brand" : "neutral"}>
              {TICKET_STATUS_LABEL[status]}
            </Badge>

            <span className="text-xs font-medium tracking-wider text-muted">
              TICKET {ticketId.slice(-6).toUpperCase()}
            </span>
          </div>

          <h3 className="mt-4 text-2xl font-black leading-tight tracking-tight text-fg sm:text-3xl">
            {eventTitle}
          </h3>

          <p className="mt-2 text-sm font-extrabold tracking-[0.16em] text-brand uppercase">
            {ticketName}
          </p>

          <ul className="mt-6 space-y-3 text-sm text-muted">
            {startsAt ? (
              <li className="flex items-start gap-3">
                <CalendarDays
                  className="mt-0.5 size-4 shrink-0 text-brand"
                  aria-hidden="true"
                />

                <span>{formatDateTime(startsAt)}</span>
              </li>
            ) : null}

            {venue ? (
              <li className="flex items-start gap-3">
                <MapPin
                  className="mt-0.5 size-4 shrink-0 text-brand"
                  aria-hidden="true"
                />

                <span className="min-w-0">
                  <span>{venue}</span>

                  {isValid ? (
                    <>
                      {" "}
                      <a
                        href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(venue)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="ml-1 inline-flex font-bold text-brand underline underline-offset-4"
                      >
                        Get directions
                      </a>
                    </>
                  ) : null}
                </span>
              </li>
            ) : null}

            {seat ? (
              <li className="flex items-start gap-3">
                <Ticket
                  className="mt-0.5 size-4 shrink-0 text-brand"
                  aria-hidden="true"
                />

                <span className="font-semibold text-fg">{seat}</span>
              </li>
            ) : null}
          </ul>

          {startsAt && isValid ? (
            <div className="mt-6 border-t border-line pt-4">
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

          {orderReference ? (
            <p className="mt-5 border-t border-line pt-4 text-xs font-medium tracking-wide text-muted">
              ORDER REFERENCE{" "}
              <span className="font-bold text-fg">{orderReference}</span>
            </p>
          ) : null}
        </div>

        <div className="relative flex flex-col items-center justify-center gap-3 border-t border-dashed border-line bg-black p-6 sm:w-64 sm:border-t-0 sm:border-l">
          <span
            className="absolute -top-3 left-1/2 size-6 -translate-x-1/2 rounded-full border border-line bg-black sm:top-1/2 sm:-left-3 sm:translate-x-0 sm:-translate-y-1/2"
            aria-hidden="true"
          />

          {isVoid ? (
            <div className="flex min-h-48 flex-col items-center justify-center text-center">
              <Ticket
                className="size-9 text-muted"
                aria-hidden="true"
              />

              <p className="mt-4 max-w-40 text-sm font-semibold text-muted">
                This ticket is no longer valid.
              </p>
            </div>
          ) : (
            <>
              <div className="rounded-sm bg-white p-3">
                <button
                  type="button"
                  disabled={!isValid}
                  onClick={() => setEnlarged(true)}
                  aria-label="Show QR code full screen"
                  className={cx(
                    "block rounded-sm bg-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand",
                    !isValid && "cursor-default",
                  )}
                >
                  <QRCodeSVG
                    value={code}
                    size={156}
                    level="M"
                    bgColor="#FFFFFF"
                    fgColor="#000000"
                  />
                </button>
              </div>

              <p className="text-center text-xs font-semibold uppercase tracking-wider text-muted">
                {isUsed
                  ? `Ticket used${usedAt ? ` · ${formatDateTime(usedAt)}` : ""}`
                  : "Scan this code at the entrance"}
              </p>

              {isValid ? (
                <>
                  <p className="text-center text-xs text-muted">
                    Select the QR code to enlarge it.
                  </p>

                  <div className="mt-2">
                    <DownloadTicketButton
                      path={`/tickets/${ticketId}/pdf`}
                      fileName={`ticket-${ticketId.slice(-6).toUpperCase()}.pdf`}
                      label="Download ticket PDF"
                      variant="secondary"
                    />
                  </div>
                </>
              ) : null}
            </>
          )}
        </div>
      </div>

      {footer ? (
        <div className="border-t border-line bg-black px-5 py-5 sm:px-7">
          {footer}
        </div>
      ) : null}

      {enlarged && isValid ? (
        <QrFullscreen
          code={code}
          title={eventTitle}
          subtitle={seat ? `${ticketName} · ${seat}` : ticketName}
          onClose={() => setEnlarged(false)}
        />
      ) : null}
    </Card>
  );
}

/*
 * END OF FILE: frontend/src/components/TicketCard.tsx
 */
