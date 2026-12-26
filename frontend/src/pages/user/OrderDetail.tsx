// ==========================================
// FILE: frontend/src/pages/user/OrderDetail.tsx
// PURPOSE: One order: what was bought, its status and, once paid, the tickets with QR codes, seats and PDF downloads, cost splitting and a way to ask for a refund.
// ==========================================
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, Receipt } from "lucide-react";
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

export default function OrderDetail() {
  const { orderId } = useParams<{ orderId: string }>();
  const [params] = useSearchParams();
  const justPaid = params.get("paid") === "1";
  const [copied, setCopied] = useState<string | null>(null);

  const query = useQuery({
    queryKey: ["order", orderId],
    queryFn: () => api.get<Order>(`/orders/${orderId}`),
    enabled: Boolean(orderId),
  });

  const order = query.data;
  useTitle(order ? `Order ${order.reference}` : "Order");

  if (query.isPending) return <PageSpinner />;

  if (query.isError || !order) {
    const notFound = query.error instanceof ApiRequestError && query.error.status === 404;
    return notFound ? (
      <EmptyState
        icon={<Receipt className="size-6" aria-hidden="true" />}
        title="Order not found"
        action={
          <Link to="/account/orders" className={buttonClasses("secondary")}>
            My orders
          </Link>
        }
      />
    ) : (
      <Alert>{errorMessage(query.error)}</Alert>
    );
  }

  // Each ticket belongs to a ticket type, which tells us its name and event.
  const itemByType = new Map(order.items.map((item) => [item.ticketTypeId, item]));
  const showTickets = order.status === "PAID" || order.status === "REFUNDED";
  const resale = isResaleOrder(order);

  // The server also sends the seat of each ticket (empty for general admission).
  const tickets = order.tickets as SeatedOrderTicket[];
  const validCount = tickets.filter((t) => t.status === "VALID").length;

  return (
    <div>
      <Link to="/account/orders" className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-fg">
        <ArrowLeft className="size-4" aria-hidden="true" />
        All orders
      </Link>

      {justPaid && order.status === "PAID" ? (
        <div className="mb-6">
          <Alert variant="success">
            {order.totalCents === 0 ? "Your tickets are ready." : "Payment received. Your tickets are ready."} We also emailed you a
            confirmation.
          </Alert>
        </div>
      ) : null}

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-fg">{orderTitle(order)}</h2>
          <p className="mt-1 text-sm text-muted">
            Order {order.reference} · placed {formatDateTime(order.createdAt)}{" "}
            <button
              type="button"
              className="font-semibold text-gold underline"
              onClick={() => {
                navigator.clipboard
                  .writeText(order.reference)
                  .then(() => setCopied(order.reference))
                  .catch(() => setCopied(null));
              }}
            >
              {copied === order.reference ? "Copied" : "Copy reference"}
            </button>
          </p>
        </div>
        <OrderStatusBadge status={order.status} />
      </div>

      <Card className="mt-6 p-6">
        {!resale ? (
          <ul className="space-y-3 border-b border-line pb-5">
            {order.items.map((item) => (
              <li key={item.id} className="flex items-start justify-between gap-4 text-sm">
                <span className="text-muted">
                  <span className="font-semibold text-fg">{item.quantity} ×</span> {item.ticketType.name}
                  {item.ticketType.event ? <span className="block text-xs">{item.ticketType.event.title}</span> : null}
                </span>
                <span className="shrink-0 font-medium text-fg">{formatMoney(order.discountCents > 0 ? item.unitPriceCents * item.quantity : item.subtotalCents, order.currency)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="border-b border-line pb-5 text-sm text-muted">A ticket bought from another fan on Ticket Take It.</p>
        )}
        {order.discountCents > 0 ? (
          <div className="mt-5 flex items-baseline justify-between text-sm">
            <span className="text-muted">Promo code</span>
            <span className="font-medium text-ok">-{formatMoney(order.discountCents, order.currency)}</span>
          </div>
        ) : null}
        <div className="mt-5 flex items-baseline justify-between">
          <span className="text-sm text-muted">Total</span>
          <span className="text-xl font-extrabold text-fg">{formatMoney(order.totalCents, order.currency)}</span>
        </div>

        {order.status === "PAID" || order.status === "REFUNDED" ? (
          <Link to={`/account/orders/${order.id}/receipt`} className={`${buttonClasses("secondary")} mt-6 w-full`}>
            View receipt
          </Link>
        ) : null}
        {isUnpaid(order.status) ? (
          <Link to={`/checkout/${order.id}`} className={`${buttonClasses("primary", "lg")} mt-6 w-full`}>
            Complete payment
          </Link>
        ) : null}
      </Card>

      {order.status === "PAID" && !resale && order.totalCents > 0 && validCount > 1 ? (
        <SplitCost key={order.id} title={orderTitle(order)} totalCents={order.totalCents} currency={order.currency} people={validCount} />
      ) : null}

      {/* cancel and refund, or ask the organiser. Only for paid orders that were bought from the organiser */}
      <RefundPanel orderId={order.id} enabled={order.status === "PAID" && !resale} total={formatMoney(order.totalCents, order.currency)} />

      {resale && order.status === "PAID" ? (
        <div className="mt-6">
          <Alert variant="success">
            The ticket is yours now, with a new QR code made just for you. Find it, and download it as a PDF, under{" "}
            <Link to="/account/tickets" className="font-semibold underline underline-offset-4">
              My tickets
            </Link>
            .
          </Alert>
        </div>
      ) : null}

      {order.status === "REFUNDED" ? (
        <div className="mt-6">
          <Alert variant="info">
            This order was refunded and its tickets are no longer valid. Refunds can take a few days to reach you, depending on how
            you paid.
          </Alert>
        </div>
      ) : null}

      {order.status === "CANCELLED" || order.status === "EXPIRED" ? (
        <div className="mt-6">
          <Alert variant="info">This order was not paid, so no tickets were issued.</Alert>
        </div>
      ) : null}

      {showTickets && tickets.length > 0 ? (
        <section className="mt-10">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-sm font-semibold tracking-widest text-gold uppercase">Your tickets</h3>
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
                  venue={event ? `${event.venue}, ${event.city}` : undefined}
                  seat={ticket.seat ? seatLabel(ticket.seat) : undefined}
                  orderReference={order.reference}
                />
              );
            })}
          </div>
        </section>
      ) : null}
    </div>
  );
}
// ==========================================
// END OF FILE: frontend/src/pages/user/OrderDetail.tsx
// ==========================================