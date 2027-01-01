
/*
 * PROJECT: Ticket Take It
 * PATH: frontend/src/pages/user/CheckoutComplete.tsx
 * STATUS: PURE-CONTRAST PAYMENT CONFIRMATION REDESIGN
 * PURPOSE: Handles the return from Paystack and waits for payment confirmation.
 * DETAILED EXPLANATION:
 * Preserves payment-status polling, failure handling, timeout handling,
 * expired-order messaging, query invalidation and navigation to the paid order.
 * Does not mark an order as paid on the client.
 */

import { useEffect } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, ArrowRight, Clock3, XCircle } from "lucide-react";
import Alert from "../../components/ui/Alert";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import { Spinner } from "../../components/ui/Spinner";
import { buttonClasses } from "../../components/ui/styles";
import { usePaymentStatus } from "../../lib/usePaymentStatus";
import { useTitle } from "../../lib/useTitle";

export default function CheckoutComplete() {
  useTitle("Confirming payment");

  const [params] = useSearchParams();
  const orderId = params.get("orderId") ?? undefined;
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const progress = usePaymentStatus(orderId, Boolean(orderId));
  const data = progress.data;

  useEffect(() => {
    if (!data?.paid || !orderId) return;

    void queryClient.invalidateQueries({ queryKey: ["order", orderId] });
    void queryClient.invalidateQueries({ queryKey: ["my-orders"] });
    void queryClient.invalidateQueries({ queryKey: ["my-tickets"] });

    navigate(`/account/orders/${orderId}?paid=1`, { replace: true });
  }, [data?.paid, orderId, navigate, queryClient]);

  if (!orderId) {
    return (
      <main className="mx-auto max-w-xl px-4 py-16 sm:px-6">
        <Card className="border-white/10 bg-[#080808] p-6 shadow-none sm:p-8">
          <Alert>
            This page needs an order. Open your orders to see where things stand.
          </Alert>

          <Link
            to="/account/orders"
            className={`${buttonClasses("secondary")} mt-6`}
          >
            My orders
          </Link>
        </Card>
      </main>
    );
  }

  const failed = Boolean(data && !data.paid && data.failureReason);
  const closed = Boolean(
    data &&
    !data.paid &&
    (data.orderStatus === "CANCELLED" || data.orderStatus === "EXPIRED"),
  );

  return (
    <main className="min-h-[65vh] bg-black px-4 py-14 text-white sm:px-6 sm:py-20">
      <div className="mx-auto flex max-w-lg flex-col">
        <div className="mb-7 text-center">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#FF5A1F]">
            Ticket Take It
          </p>
          <h1 className="mt-3 text-3xl font-black tracking-tight text-white">
            Payment confirmation
          </h1>
          <p className="mt-2 text-sm text-white/45">
            We are checking the payment provider's confirmation.
          </p>
        </div>

        <Card className="flex flex-col items-center border-white/10 bg-[#080808] p-7 text-center shadow-none sm:p-10">
          {failed ? (
            <>
              <div className="flex size-16 items-center justify-center rounded-full border border-[#FF5A1F]/30 bg-[#FF5A1F]/10">
                <XCircle className="size-8 text-[#FF5A1F]" aria-hidden="true" />
              </div>

              <h2 className="mt-5 text-xl font-bold text-white">
                The payment didn't go through
              </h2>

              <p className="mt-2 text-sm leading-6 text-white/55">
                {data?.failureReason}
              </p>

              <Link
                to={`/checkout/${orderId}`}
                className={`${buttonClasses("primary")} mt-7`}
              >
                Try again
                <ArrowRight className="ml-2 size-4" />
              </Link>
            </>
          ) : progress.timedOut ? (
            <>
              <div className="flex size-16 items-center justify-center rounded-full border border-white/15 bg-white/5">
                <Clock3 className="size-8 text-[#FF5A1F]" aria-hidden="true" />
              </div>

              <h2 className="mt-5 text-xl font-bold text-white">
                Still waiting for confirmation
              </h2>

              <p className="mt-2 text-sm leading-6 text-white/55">
                Your bank or payment provider is taking longer than usual. If you were charged, your tickets will appear in your account once the payment is confirmed. We will also email you.
              </p>

              <Link
                to="/account/orders"
                className={`${buttonClasses("secondary")} mt-7`}
              >
                Go to my orders
              </Link>

              <Button
                variant="ghost"
                className="mt-2"
                onClick={() => window.location.reload()}
              >
                Check again
              </Button>
            </>
          ) : (
            <>
              <div className="flex size-20 items-center justify-center rounded-full border border-[#FF5A1F]/25 bg-[#FF5A1F]/10">
                <Spinner className="size-9" />
              </div>

              <h2 className="mt-5 text-xl font-bold text-white">
                Confirming your payment...
              </h2>

              <p className="mt-2 text-sm leading-6 text-white/55">
                This usually takes a few seconds. Please keep this page open.
              </p>

              {closed && data ? (
                <div className="mt-6 w-full rounded-xl border border-[#FF5A1F]/25 bg-[#FF5A1F]/6 p-4 text-left">
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="mt-0.5 size-5 shrink-0 text-[#FF5A1F]" aria-hidden="true" />
                    <p className="text-sm leading-6 text-white/75">
                      Your reservation ended before the payment arrived. If you were charged, keep order reference{" "}
                      <span className="font-bold text-white">{data.reference}</span>.
                      We will issue your tickets or refund you.
                    </p>
                  </div>
                </div>
              ) : null}
            </>
          )}
        </Card>

        <p className="mt-5 text-center text-xs text-white/30">
          Payment confirmation is verified by the server.
        </p>
      </div>
    </main>
  );
}

/* END OF FILE: frontend/src/pages/user/CheckoutComplete.tsx */
