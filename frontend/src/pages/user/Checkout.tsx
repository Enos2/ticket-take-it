
/*
 * PROJECT: Ticket Take It
 * PATH: frontend/src/pages/user/Checkout.tsx
 * STATUS: CINEMATIC 2.1 — CHECKOUT REDESIGN
 * PURPOSE: Deliver a polished and responsive ticket payment experience.
 * DETAILED EXPLANATION:
 * - Preserves Paystack, Stripe and M-Pesa payment integrations.
 * - Preserves payment verification and order status handling.
 * - Preserves reservation countdown and order cancellation.
 * - Preserves Kenyan phone validation.
 * - Improves payment selection, price presentation and responsive layout.
 * - Does not introduce advertisements into the payment experience.
 */

import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Clock,
  CreditCard,
  Globe,
  LockKeyhole,
  ShieldCheck,
  Smartphone,
  Ticket,
  Wallet,
} from "lucide-react";

import Alert from "../../components/ui/Alert";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import EmptyState from "../../components/ui/EmptyState";
import { Field } from "../../components/ui/Field";
import { PageSpinner, Spinner } from "../../components/ui/Spinner";
import { buttonClasses } from "../../components/ui/styles";

import { ApiRequestError, api, errorMessage } from "../../lib/api";
import { useAuth } from "../../lib/authStore";
import { cx } from "../../lib/cx";
import { formatMoney } from "../../lib/format";
import { formatCountdown, isUnpaid, orderTitle } from "../../lib/orders";
import type {
  AnyInitializedPayment,
  AvailablePaymentMethods,
} from "../../lib/payments";
import { useCountdown } from "../../lib/useCountdown";
import { usePaymentStatus } from "../../lib/usePaymentStatus";
import { useTitle } from "../../lib/useTitle";
import type { Order } from "../../lib/types";

type Provider = "PAYSTACK" | "STRIPE" | "MPESA";

const looksLikeKenyanPhone = (value: string) =>
  /^(?:\+?254|0)?[17]\d{8}$/.test(value.replace(/[\s-]/g, ""));

const paymentIcons = {
  PAYSTACK: CreditCard,
  STRIPE: Globe,
  MPESA: Smartphone,
};

function CheckoutHeading() {
  return (
    <div className="mb-8">
      <Link
        to="/account/orders"
        className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-muted transition-colors hover:text-fg"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to orders
      </Link>

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-2 text-xs font-bold tracking-[0.2em] text-brand uppercase">
            Almost there
          </p>

          <h1 className="text-4xl font-black tracking-tight text-fg sm:text-5xl">
            Checkout<span className="text-brand">.</span>
          </h1>

          <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted sm:text-base">
            Complete your payment and get ready for an experience worth
            remembering.
          </p>
        </div>

        <div className="hidden items-center gap-2 rounded-full border border-ok/20 bg-ok/5 px-4 py-2 text-xs font-bold text-ok sm:inline-flex">
          <LockKeyhole className="size-3.5" aria-hidden="true" />
          Secure checkout
        </div>
      </div>

      <div className="mt-7 flex items-center gap-3">
        <div className="flex size-8 items-center justify-center rounded-full bg-brand text-xs font-black text-white">
          1
        </div>
        <div className="h-px flex-1 bg-brand/50" />
        <div className="flex size-8 items-center justify-center rounded-full border border-line bg-panel text-xs font-bold text-muted">
          2
        </div>
        <div className="h-px flex-1 bg-line" />
        <div className="flex size-8 items-center justify-center rounded-full border border-line bg-panel text-xs font-bold text-muted">
          3
        </div>
      </div>

      <div className="mt-2 flex justify-between text-[10px] font-bold tracking-widest text-muted uppercase">
        <span className="text-brand">Payment</span>
        <span>Confirmation</span>
        <span>Your tickets</span>
      </div>
    </div>
  );
}

function PaymentMethodCard({
  id,
  title,
  description,
  selected,
  onSelect,
}: {
  id: Provider;
  title: string;
  description: string;
  selected: boolean;
  onSelect: () => void;
}) {
  const Icon = paymentIcons[id];

  return (
    <label
      className={cx(
        "group relative flex cursor-pointer items-center gap-4 overflow-hidden rounded-2xl border p-4 transition-all duration-200 sm:p-5",
        selected
          ? "border-brand bg-brand/[0.07] shadow-[0_0_0_1px_rgba(255,96,61,0.12)]"
          : "border-line bg-ink/50 hover:border-white/20 hover:bg-white/2.5",
      )}
    >
      <input
        type="radio"
        name="payment-method"
        className="sr-only"
        checked={selected}
        onChange={onSelect}
      />

      <div
        className={cx(
          "flex size-12 shrink-0 items-center justify-center rounded-xl transition-colors",
          selected
            ? "bg-brand text-white"
            : "bg-panel-2 text-muted group-hover:text-fg",
        )}
      >
        <Icon className="size-5" aria-hidden="true" />
      </div>

      <div className="min-w-0 flex-1">
        <p className="font-bold text-fg">{title}</p>
        <p className="mt-1 text-xs leading-relaxed text-muted sm:text-sm">
          {description}
        </p>
      </div>

      <span
        className={cx(
          "flex size-6 shrink-0 items-center justify-center rounded-full border transition-colors",
          selected
            ? "border-brand bg-brand text-white"
            : "border-line text-transparent",
        )}
      >
        {selected ? <Check className="size-3.5" aria-hidden="true" /> : null}
      </span>

      {selected ? (
        <span className="absolute inset-y-0 left-0 w-1 bg-brand" />
      ) : null}
    </label>
  );
}

export default function Checkout() {
  useTitle("Checkout");

  const { orderId } = useParams<{ orderId: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const user = useAuth((s) => s.user);

  const orderQuery = useQuery({
    queryKey: ["order", orderId],
    queryFn: () => api.get<Order>(`/orders/${orderId}`),
    enabled: Boolean(orderId),
  });

  const methodsQuery = useQuery({
    queryKey: ["payment-methods"],
    queryFn: () => api.get<AvailablePaymentMethods>("/payments/methods"),
    staleTime: 5 * 60_000,
  });

  const order = orderQuery.data;
  const secondsLeft = useCountdown(order?.reservationExpiresAt);
  const expired = secondsLeft === 0;

  const [chosen, setChosen] = useState<Provider | null>(null);
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [error, setError] = useState<string | null>(null);
  const [waiting, setWaiting] = useState(false);
  const [slow, setSlow] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);

  const progress = usePaymentStatus(orderId, waiting);

  useEffect(() => {
    if (!waiting) return;

    const id = window.setTimeout(() => setSlow(true), 90_000);

    return () => {
      window.clearTimeout(id);
      setSlow(false);
    };
  }, [waiting]);

  useEffect(() => {
    if (!progress.data?.paid || !orderId) return;

    void queryClient.invalidateQueries({ queryKey: ["order", orderId] });
    void queryClient.invalidateQueries({ queryKey: ["my-orders"] });
    void queryClient.invalidateQueries({ queryKey: ["my-tickets"] });

    navigate(`/account/orders/${orderId}?paid=1`, { replace: true });
  }, [progress.data?.paid, orderId, navigate, queryClient]);

  const failureReason = progress.data?.failureReason;

  if (waiting && failureReason) {
    setWaiting(false);
    setError(failureReason);
  }

  const pay = useMutation({
    mutationFn: (provider: Provider) =>
      api.post<AnyInitializedPayment>(
        `/payments/initialize/${orderId}`,
        provider === "MPESA"
          ? { provider, phone: phone.trim() }
          : { provider },
      ),

    onSuccess: (data) => {
      if (data.provider === "PAYSTACK") {
        window.location.assign(data.authorizationUrl);
        return;
      }

      if (data.provider === "STRIPE") {
        window.location.assign(data.checkoutUrl);
        return;
      }

      queryClient.removeQueries({
        queryKey: ["payment-status", orderId],
      });

      setWaiting(true);
    },

    onError: (err) => setError(errorMessage(err)),
  });

  const cancel = useMutation({
    mutationFn: () => api.post<Order>(`/orders/${orderId}/cancel`),

    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["my-orders"] });
      void queryClient.invalidateQueries({ queryKey: ["events"] });

      navigate("/events", { replace: true });
    },

    onError: (err) => {
      setConfirmCancel(false);
      setError(errorMessage(err));
    },
  });

  if (orderQuery.isPending) return <PageSpinner />;

  if (orderQuery.isError || !order) {
    const notFound =
      orderQuery.error instanceof ApiRequestError &&
      orderQuery.error.status === 404;

    return (
      <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
        {notFound ? (
          <EmptyState
            icon={<Clock className="size-6" aria-hidden="true" />}
            title="Order not found"
            action={
              <Link to="/events" className={buttonClasses("secondary")}>
                Browse events
              </Link>
            }
          />
        ) : (
          <Alert>{errorMessage(orderQuery.error)}</Alert>
        )}
      </div>
    );
  }

  if (order.status === "PAID") {
    return <Navigate to={`/account/orders/${order.id}`} replace />;
  }

  if (!isUnpaid(order.status)) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
        <EmptyState
          icon={<Clock className="size-6" aria-hidden="true" />}
          title={
            order.status === "REFUNDED"
              ? "This order was refunded"
              : "This order can no longer be paid"
          }
          text="Your reservation has ended. You can pick your tickets again."
          action={
            <Link to="/events" className={buttonClasses("primary")}>
              Browse events
            </Link>
          }
        />
      </div>
    );
  }

  const methods = methodsQuery.data;

  const options: {
    id: Provider;
    title: string;
    text: string;
  }[] = [];

  if (methods?.paystack) {
    options.push({
      id: "PAYSTACK",
      title: "Card or mobile money",
      text: "Complete your payment securely through Paystack.",
    });
  }

  if (methods?.stripe) {
    options.push({
      id: "STRIPE",
      title: "International card",
      text: "Pay with Visa, Mastercard and other supported cards.",
    });
  }

  if (methods?.mpesa && order.currency === "KES") {
    options.push({
      id: "MPESA",
      title: "M-Pesa",
      text: "Receive a payment prompt directly on your phone.",
    });
  }

  const selected = chosen ?? options[0]?.id ?? null;
  const phoneOk = looksLikeKenyanPhone(phone);
  const total = formatMoney(order.totalCents, order.currency);
  const busy = pay.isPending || pay.isSuccess;

  return (
    <main className="min-h-screen">
      <div className="mx-auto max-w-6xl px-4 py-9 sm:px-6 lg:px-8 lg:py-12">
        <CheckoutHeading />

        <div className="grid items-start gap-7 lg:grid-cols-[minmax(0,1fr)_370px] xl:gap-9">
          <section className="min-w-0">
            {expired ? (
              <Card className="border border-brand/30 bg-brand/5 p-6">
                <Alert>
                  Your reservation has expired and the tickets were released.{" "}
                  <Link
                    to="/events"
                    className="font-semibold text-brand underline-offset-4 hover:underline"
                  >
                    Choose your tickets again
                  </Link>
                  .
                </Alert>
              </Card>
            ) : waiting ? (
              <Card className="cinematic-glow flex flex-col items-center border border-brand/30 bg-panel p-8 text-center sm:p-12">
                <div className="flex size-20 items-center justify-center rounded-full border border-brand/20 bg-brand/10">
                  <Spinner className="size-9" />
                </div>

                <p className="mt-7 text-xs font-bold tracking-[0.2em] text-brand uppercase">
                  Payment in progress
                </p>

                <h2 className="mt-2 text-2xl font-black text-fg">
                  Check your phone
                </h2>

                <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted">
                  Enter your M-Pesa PIN to approve {total}. This page will
                  update automatically when the payment is confirmed.
                </p>

                {slow ? (
                  <Alert variant="info">
                    The payment prompt is taking longer than usual. If you
                    already approved the payment, your tickets will appear
                    shortly. If the prompt never arrived, you can try again.
                  </Alert>
                ) : null}

                <Button
                  variant="secondary"
                  className="mt-7"
                  onClick={() => setWaiting(false)}
                >
                  Try again or choose another method
                </Button>
              </Card>
            ) : (
              <Card className="overflow-hidden border border-line bg-panel p-0">
                <div className="border-b border-line bg-white/2.5 px-5 py-5 sm:px-7">
                  <div className="flex items-center gap-3">
                    <div className="flex size-10 items-center justify-center rounded-xl bg-brand/10 text-brand">
                      <Wallet className="size-5" aria-hidden="true" />
                    </div>

                    <div>
                      <h2 className="font-extrabold text-fg">
                        Choose how to pay
                      </h2>
                      <p className="mt-0.5 text-xs text-muted">
                        Select your preferred payment method.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="p-5 sm:p-7">
                  {error ? (
                    <div className="mb-5">
                      <Alert>{error}</Alert>
                    </div>
                  ) : null}

                  {methodsQuery.isPending ? (
                    <div className="flex justify-center py-10">
                      <Spinner />
                    </div>
                  ) : options.length === 0 ? (
                    <Alert variant="info">
                      Online payments are not available right now. Please try
                      again later.
                    </Alert>
                  ) : (
                    <>
                      <fieldset className="space-y-3">
                        <legend className="sr-only">
                          Choose your payment method
                        </legend>

                        {options.map((option) => (
                          <PaymentMethodCard
                            key={option.id}
                            id={option.id}
                            title={option.title}
                            description={option.text}
                            selected={selected === option.id}
                            onSelect={() => {
                              setChosen(option.id);
                              setError(null);
                            }}
                          />
                        ))}
                      </fieldset>

                      {selected === "MPESA" ? (
                        <div className="mt-6">
                          <Field
                            label="M-Pesa phone number"
                            type="tel"
                            inputMode="tel"
                            autoComplete="tel"
                            placeholder="0712 345 678"
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            error={
                              phone && !phoneOk
                                ? "Enter a valid Safaricom number, for example 0712345678"
                                : undefined
                            }
                          />
                        </div>
                      ) : null}

                      <div className="mt-7 border-t border-line pt-6">
                        <div className="mb-4 flex items-center justify-between gap-3">
                          <span className="text-sm text-muted">
                            Amount to pay
                          </span>
                          <span className="text-2xl font-black tracking-tight text-fg tabular-nums">
                            {total}
                          </span>
                        </div>

                        <Button
                          size="lg"
                          className="w-full"
                          loading={busy}
                          disabled={
                            !selected ||
                            (selected === "MPESA" && !phoneOk)
                          }
                          onClick={() => {
                            if (!selected) return;
                            setError(null);
                            pay.mutate(selected);
                          }}
                        >
                          {selected === "MPESA"
                            ? `Send M-Pesa prompt · ${total}`
                            : selected === "STRIPE"
                              ? `Pay ${total} by card`
                              : `Continue to payment · ${total}`}
                          {!busy ? (
                            <ArrowRight
                              className="ml-2 size-4"
                              aria-hidden="true"
                            />
                          ) : null}
                        </Button>

                        <div className="mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-muted">
                          <span className="inline-flex items-center gap-1.5">
                            <ShieldCheck className="size-4 text-ok" />
                            Secure payment
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <LockKeyhole className="size-3.5" />
                            Protected transaction
                          </span>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </Card>
            )}
          </section>

          <aside className="min-w-0">
            <Card className="cinematic-glow overflow-hidden border border-line bg-panel p-0 lg:sticky lg:top-24">
              <div className="relative overflow-hidden bg-panel-2 px-6 py-6">
                <div className="absolute -right-10 -top-14 size-44 rounded-full bg-brand/10 blur-3xl" />

                <div className="relative">
                  <div className="flex items-center gap-2 text-xs font-bold tracking-[0.16em] text-brand uppercase">
                    <Ticket className="size-4" aria-hidden="true" />
                    Your reservation
                  </div>

                  <h2 className="mt-3 text-xl font-black text-fg">
                    Order summary
                  </h2>

                  <p className="mt-1 text-sm text-muted">
                    {orderTitle(order)}
                  </p>

                  <p className="mt-4 inline-flex rounded-lg border border-line bg-ink/60 px-3 py-2 text-xs font-semibold tracking-wide text-muted">
                    REF: {order.reference}
                  </p>
                </div>
              </div>

              <div className="p-6">
                <ul className="space-y-4">
                  {order.items.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-start justify-between gap-4"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-fg">
                          {item.ticketType.name}
                        </p>
                        <p className="mt-1 text-xs text-muted">
                          Quantity: {item.quantity}
                        </p>
                      </div>

                      <span className="shrink-0 text-sm font-semibold text-fg tabular-nums">
                        {formatMoney(
                          order.discountCents > 0
                            ? item.unitPriceCents * item.quantity
                            : item.subtotalCents,
                          order.currency,
                        )}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="my-6 border-t border-dashed border-line" />

                {order.discountCents > 0 ? (
                  <div className="mb-4 flex items-center justify-between text-sm">
                    <span className="text-muted">Promo discount</span>
                    <span className="font-bold text-ok">
                      -{formatMoney(order.discountCents, order.currency)}
                    </span>
                  </div>
                ) : null}

                <div className="flex items-end justify-between gap-3">
                  <span className="text-sm font-semibold text-muted">
                    Total payable
                  </span>

                  <span className="text-3xl font-black tracking-tight text-fg tabular-nums">
                    {total}
                  </span>
                </div>

                {secondsLeft !== null && !expired ? (
                  <div className="mt-6 rounded-2xl border border-brand/25 bg-brand/[0.07] p-4">
                    <div className="flex items-center gap-2 text-xs font-bold tracking-wide text-brand uppercase">
                      <Clock className="size-4" aria-hidden="true" />
                      Reservation countdown
                    </div>

                    <p className="mt-2 text-3xl font-black tracking-wider text-fg tabular-nums">
                      {formatCountdown(secondsLeft)}
                    </p>

                    <p className="mt-1 text-xs leading-relaxed text-muted">
                      Your selected tickets are temporarily held while you
                      complete payment.
                    </p>
                  </div>
                ) : null}

                <div className="mt-6 border-t border-line pt-5">
                  {confirmCancel ? (
                    <div>
                      <p className="mb-3 text-sm font-semibold text-fg">
                        Are you sure you want to cancel this order?
                      </p>

                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="secondary"
                          className="flex-1"
                          onClick={() => setConfirmCancel(false)}
                        >
                          Keep order
                        </Button>

                        <Button
                          size="sm"
                          variant="danger"
                          className="flex-1"
                          loading={cancel.isPending}
                          onClick={() => cancel.mutate()}
                        >
                          Cancel order
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmCancel(true)}
                      className="text-sm font-medium text-muted underline-offset-4 transition-colors hover:text-brand hover:underline"
                    >
                      Cancel this order
                    </button>
                  )}
                </div>
              </div>
            </Card>
          </aside>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-2 text-center text-xs text-muted">
          <ShieldCheck className="size-4 text-ok" aria-hidden="true" />
          Your payment is processed through the selected payment provider.
        </div>
      </div>
    </main>
  );
}

/*
 * END OF FILE: frontend/src/pages/user/Checkout.tsx
 */
