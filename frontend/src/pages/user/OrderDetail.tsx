
/*
 * PROJECT: Ticket Take It
 * PATH: frontend/src/pages/user/OrderDetail.tsx
 * STATUS: Complete customer order-detail redesign - TypeScript correction
 * PURPOSE: Display an individual order, payment state, purchased items,
 *          ticket information, receipts, refunds and cost-splitting tools.
 * DETAILED EXPLANATION:
 * Uses the existing order API and existing ticket, refund, receipt and
 * payment components. The redesign applies the approved black, white and
 * electric-orange identity without changing payment or order behaviour.
 */

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useParams, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Clipboard,
  CreditCard,
  Receipt,
  ShieldCheck,
  Ticket,
} from "lucide-react";

import DownloadTicketButton from "../../components/DownloadTicketButton";
import OrderStatusBadge from "../../components/OrderStatusBadge";
import RefundPanel from "../../components/RefundPanel";
import SplitCost from "../../components/SplitCost";
import TicketCard from "../../components/TicketCard";
import Alert from "../../components/ui/Alert";
import Card from "../../components/ui/Card";
import EmptyState from "../../components/ui/EmptyState";
import { PageSpinner } from "../../components/ui/Spinner";
import { buttonClasses } from "../../components/ui/styles";

import { ApiRequestError, api, errorMessage } from "../../lib/api";
import { formatDateTime, formatMoney } from "../../lib/format";
import { isResaleOrder, isUnpaid, orderTitle } from "../../lib/orders";
import { seatLabel } from "../../lib/seating";
import type { SeatedOrderTicket } from "../../lib/seating";
import { useTitle } from "../../lib/useTitle";
import type { Order } from "../../lib/types";

function DetailLine({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/10 py-3 last:border-b-0">
      <span className="text-sm text-white/50">{label}</span>
      <span className="text-right text-sm font-semibold text-white">
        {value}
      </span>
    </div>
  );
}

export default function OrderDetail() {
  const { orderId } = useParams<{ orderId: string }>();
  const [params] = useSearchParams();
  const justPaid = params.get("paid") === "1";
  const [copied, setCopied] = useState(false);

  const query = useQuery({
    queryKey: ["order", orderId],
    queryFn: () => api.get<Order>(`/orders/${orderId}`),
    enabled: Boolean(orderId),
  });

  const order = query.data;

  useTitle(order ? `Order ${order.reference}` : "Order details");

  if (query.isPending) {
    return <PageSpinner />;
  }

  if (query.isError || !order) {
    const notFound =
      query.error instanceof ApiRequestError &&
      query.error.status === 404;

    if (notFound) {
      return (
        <EmptyState
          icon={<Receipt className="size-6" aria-hidden="true" />}
          title="Order not found"
          action={
            <Link
              to="/account/orders"
              className={buttonClasses("secondary")}
            >
              Return to my orders
            </Link>
          }
        />
      );
    }

    return <Alert>{errorMessage(query.error)}</Alert>;
  }

  const orderReference = order.reference;

  const itemByType = new Map(
    order.items.map((item) => [item.ticketTypeId, item]),
  );

  const showTickets =
    order.status === "PAID" || order.status === "REFUNDED";

  const resale = isResaleOrder(order);

  const tickets = order.tickets as SeatedOrderTicket[];

  const validCount = tickets.filter(
    (ticket) => ticket.status === "VALID",
  ).length;

  const canSplitCost =
    order.status === "PAID" &&
    !resale &&
    order.totalCents > 0 &&
    validCount > 1;

  async function copyReference() {
    try {
      await navigator.clipboard.writeText(orderReference);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <main className="mx-auto w-full max-w-6xl space-y-7 pb-12">
      <Link
        to="/account/orders"
        className="inline-flex items-center gap-2 text-sm font-semibold text-white/55 transition-colors hover:text-[#FF5A1F]"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to my orders
      </Link>

      {justPaid && order.status === "PAID" ? (
        <Alert variant="success">
          {order.totalCents === 0
            ? "Your tickets are ready."
            : "Payment received. Your tickets are ready."}{" "}
          A confirmation has also been sent to your email.
        </Alert>
      ) : null}

      <section className="relative overflow-hidden rounded-2xl border border-white/10 bg-black p-6 sm:p-8">
        <div className="absolute inset-y-0 left-0 w-1 bg-[#FF5A1F]" />

        <div className="flex flex-wrap items-start justify-between gap-5">
          <div className="min-w-0">
            <p className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-[#FF5A1F]">
              Order details
            </p>

            <h1 className="text-2xl font-black tracking-tight text-white sm:text-3xl">
              {orderTitle(order)}
            </h1>

            <p className="mt-3 text-sm text-white/50">
              Order reference
            </p>

            <div className="mt-1 flex flex-wrap items-center gap-3">
              <span className="font-mono text-sm font-bold text-white">
                {orderReference}
              </span>

              <button
                type="button"
                onClick={copyReference}
                className="inline-flex items-center gap-1.5 rounded-md border border-white/15 px-2.5 py-1.5 text-xs font-semibold text-white/65 transition-colors hover:border-[#FF5A1F] hover:text-[#FF5A1F]"
              >
                {copied ? (
                  <Check className="size-3.5" aria-hidden="true" />
                ) : (
                  <Clipboard className="size-3.5" aria-hidden="true" />
                )}
                {copied ? "Copied" : "Copy reference"}
              </button>
            </div>

            <p className="mt-3 text-xs text-white/40">
              Placed {formatDateTime(order.createdAt)}
            </p>
          </div>

          <OrderStatusBadge status={order.status} />
        </div>

        <div className="mt-7 grid grid-cols-2 gap-4 border-t border-white/10 pt-5 sm:grid-cols-3">
          <div>
            <p className="text-xs text-white/45">Order total</p>
            <p className="mt-1 text-lg font-black text-white">
              {formatMoney(order.totalCents, order.currency)}
            </p>
          </div>

          <div>
            <p className="text-xs text-white/45">Tickets issued</p>
            <p className="mt-1 text-lg font-black text-white">
              {showTickets ? tickets.length : "—"}
            </p>
          </div>

          <div className="col-span-2 sm:col-span-1">
            <p className="text-xs text-white/45">Valid tickets</p>
            <p className="mt-1 text-lg font-black text-[#FF5A1F]">
              {showTickets ? validCount : "—"}
            </p>
          </div>
        </div>
      </section>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-6">
          <Card className="border border-white/10 bg-black p-5 sm:p-6">
            <div className="mb-5 flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-lg bg-[#FF5A1F]/10 text-[#FF5A1F]">
                <Receipt className="size-5" aria-hidden="true" />
              </div>

              <div>
                <h2 className="font-bold text-white">
                  Purchase breakdown
                </h2>
                <p className="text-xs text-white/45">
                  Summary of this transaction
                </p>
              </div>
            </div>

            {!resale ? (
              <ul className="space-y-4 border-b border-white/10 pb-5">
                {order.items.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-start justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-white">
                        {item.quantity} × {item.ticketType.name}
                      </p>

                      {item.ticketType.event ? (
                        <p className="mt-1 text-xs text-white/45">
                          {item.ticketType.event.title}
                        </p>
                      ) : null}
                    </div>

                    <p className="shrink-0 text-sm font-semibold text-white">
                      {formatMoney(
                        order.discountCents > 0
                          ? item.unitPriceCents * item.quantity
                          : item.subtotalCents,
                        order.currency,
                      )}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="border-b border-white/10 pb-5 text-sm text-white/55">
                This ticket was purchased from another fan through the
                Ticket Take It resale marketplace.
              </p>
            )}

            {order.discountCents > 0 ? (
              <div className="flex items-center justify-between gap-3 border-b border-white/10 py-4">
                <span className="text-sm text-white/50">
                  Promotional discount
                </span>

                <span className="text-sm font-semibold text-[#FF5A1F]">
                  -{formatMoney(order.discountCents, order.currency)}
                </span>
              </div>
            ) : null}

            <div className="flex items-center justify-between gap-3 pt-5">
              <span className="text-sm font-semibold text-white/65">
                Total paid
              </span>

              <span className="text-2xl font-black text-white">
                {formatMoney(order.totalCents, order.currency)}
              </span>
            </div>
          </Card>

          {showTickets && tickets.length > 0 ? (
            <section>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex size-10 items-center justify-center rounded-lg bg-[#FF5A1F]/10 text-[#FF5A1F]">
                    <Ticket className="size-5" aria-hidden="true" />
                  </div>

                  <div>
                    <h2 className="font-bold text-white">
                      Tickets in this order
                    </h2>
                    <p className="text-xs text-white/45">
                      Your issued tickets and entry information
                    </p>
                  </div>
                </div>

                {validCount > 1 ? (
                  <DownloadTicketButton
                    path={`/tickets/order/${order.id}/pdf`}
                    fileName={`tickets-${order.reference}.pdf`}
                    label={`Download all ${validCount} (PDF)`}
                    variant="secondary"
                  />
                ) : null}
              </div>

              <div className="space-y-4">
                {tickets.map((ticket) => {
                  const item = itemByType.get(ticket.ticketTypeId);
                  const event = item?.ticketType.event;

                  return (
                    <TicketCard
                      key={ticket.id}
                      ticketId={ticket.id}
                      code={ticket.code}
                      status={ticket.status}
                      ticketName={item?.ticketType.name ?? "Ticket"}
                      eventTitle={event?.title ?? "Event"}
                      startsAt={event?.startsAt}
                      endsAt={event?.endsAt}
                      venue={
                        event
                          ? `${event.venue}, ${event.city}`
                          : undefined
                      }
                      seat={
                        ticket.seat
                          ? seatLabel(ticket.seat)
                          : undefined
                      }
                      orderReference={order.reference}
                    />
                  );
                })}
              </div>
            </section>
          ) : null}
        </div>

        <aside className="space-y-6">
          <Card className="border border-white/10 bg-black p-5">
            <h2 className="font-bold text-white">Order actions</h2>

            <p className="mt-1 text-xs text-white/45">
              Manage your purchase
            </p>

            {order.status === "PAID" ||
            order.status === "REFUNDED" ? (
              <Link
                to={`/account/orders/${order.id}/receipt`}
                className={`${buttonClasses("secondary")} mt-5 w-full`}
              >
                <Receipt className="size-4" aria-hidden="true" />
                View receipt
                <ArrowRight className="ml-auto size-4" aria-hidden="true" />
              </Link>
            ) : null}

            {isUnpaid(order.status) ? (
              <Link
                to={`/checkout/${order.id}`}
                className={`${buttonClasses("primary", "lg")} mt-5 w-full`}
              >
                <CreditCard className="size-4" aria-hidden="true" />
                Complete payment
                <ArrowRight className="ml-auto size-4" aria-hidden="true" />
              </Link>
            ) : null}

            <div className="mt-5 border-t border-white/10 pt-3">
              <DetailLine
                label="Reference"
                value={orderReference}
              />

              <DetailLine
                label="Placed"
                value={formatDateTime(order.createdAt)}
              />
            </div>

            <div className="mt-4 flex items-start gap-3 border-t border-white/10 pt-4">
              <ShieldCheck
                className="mt-0.5 size-5 shrink-0 text-[#FF5A1F]"
                aria-hidden="true"
              />

              <p className="text-xs leading-5 text-white/45">
                Keep your order reference for support enquiries. Ticket
                validity and payment status are verified by the platform.
              </p>
            </div>
          </Card>

          {canSplitCost ? (
            <SplitCost
              key={order.id}
              title={orderTitle(order)}
              totalCents={order.totalCents}
              currency={order.currency}
              people={validCount}
            />
          ) : null}
        </aside>
      </div>

      <RefundPanel
        orderId={order.id}
        enabled={order.status === "PAID" && !resale}
        total={formatMoney(order.totalCents, order.currency)}
      />

      {resale && order.status === "PAID" ? (
        <Alert variant="success">
          This resale ticket now belongs to you and has a new QR code.
          Find it and download it from{" "}
          <Link
            to="/account/tickets"
            className="font-semibold underline underline-offset-4"
          >
            My tickets
          </Link>
          .
        </Alert>
      ) : null}

      {order.status === "REFUNDED" ? (
        <Alert variant="info">
          This order was refunded and its tickets are no longer valid.
          Depending on your payment provider, the funds may take a few
          days to reach you.
        </Alert>
      ) : null}

      {order.status === "CANCELLED" ||
      order.status === "EXPIRED" ? (
        <Alert variant="info">
          This order was not paid, so no tickets were issued.
        </Alert>
      ) : null}
    </main>
  );
}

/*
 * END OF FILE: frontend/src/pages/user/OrderDetail.tsx
 */
