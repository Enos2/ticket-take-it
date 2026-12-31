/*
 * PROJECT: Ticket Take It
 * PATH: frontend/src/pages/public/VerifyEmail.tsx
 * STATUS: CINEMATIC 2.2 REDESIGN
 * PURPOSE: Verify a user's email address using the emailed token.
 * DETAILED EXPLANATION:
 * - Preserves the existing verification API request.
 * - Preserves the single-use token protection against duplicate requests.
 * - Preserves account refresh after successful verification.
 * - Preserves success, failure and missing-token states.
 * - Improves the verification screen and its visual feedback.
 */

import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  MailCheck,
  ShieldCheck,
  XCircle,
} from "lucide-react";

import AuthShell from "../../components/AuthShell";
import Card from "../../components/ui/Card";
import { Spinner } from "../../components/ui/Spinner";

import { buttonClasses } from "../../components/ui/styles";
import { api, errorMessage } from "../../lib/api";
import { useAuth } from "../../lib/authStore";
import { useTitle } from "../../lib/useTitle";

type State = "verifying" | "success" | "error";

export default function VerifyEmail() {
  useTitle("Verify email");

  const [params] = useSearchParams();
  const token = params.get("token");

  const reloadUser = useAuth((s) => s.reloadUser);

  const [state, setState] = useState<State>(
    token ? "verifying" : "error",
  );

  const [message, setMessage] = useState(
    token
      ? ""
      : "This link is missing its token. Open the verification link from your email again.",
  );

  // Prevent duplicate requests for a single-use verification token.
  const started = useRef(false);

  useEffect(() => {
    if (!token || started.current) return;

    started.current = true;

    api
      .post("/auth/verify-email", { token }, { auth: false })
      .then(() => {
        setState("success");
        void reloadUser();
      })
      .catch((err: unknown) => {
        setMessage(errorMessage(err));
        setState("error");
      });
  }, [token, reloadUser]);

  return (
    <AuthShell
      title={
        state === "verifying"
          ? "Confirming your email."
          : state === "success"
            ? "You're verified."
            : "Let's try that again."
      }
      intro={
        state === "verifying"
          ? "We're checking your verification link. This should only take a moment."
          : state === "success"
            ? "Your email address has been confirmed and your account is ready."
            : "We couldn't complete email verification using this link."
      }
    >
      <Card className="overflow-hidden border-white/10 bg-panel p-7 text-center sm:p-9">
        {state === "verifying" ? (
          <>
            <span className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-brand/10 text-brand">
              <Spinner className="size-8" />
            </span>

            <p className="mt-6 text-xs font-bold tracking-[0.2em] text-brand uppercase">
              Verification in progress
            </p>

            <h2 className="mt-3 text-xl font-black text-fg">
              Checking your link...
            </h2>

            <p className="mt-3 text-sm leading-7 text-muted">
              Please keep this page open while we confirm your email address.
            </p>
          </>
        ) : state === "success" ? (
          <>
            <span className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-ok/10 text-ok">
              <CheckCircle2 className="size-9" aria-hidden="true" />
            </span>

            <p className="mt-6 text-xs font-bold tracking-[0.2em] text-ok uppercase">
              Verification complete
            </p>

            <h2 className="mt-3 text-2xl font-black text-fg">
              Welcome aboard.
            </h2>

            <p className="mt-3 text-sm leading-7 text-muted">
              Your email has been verified. You're ready to explore events and
              manage your bookings.
            </p>

            <div className="mt-6 rounded-xl border border-line bg-ink/50 p-4 text-left">
              <div className="flex items-start gap-3">
                <ShieldCheck
                  className="mt-0.5 size-5 shrink-0 text-ok"
                  aria-hidden="true"
                />
                <p className="text-xs leading-6 text-muted">
                  Your account email verification is complete.
                </p>
              </div>
            </div>

            <Link
              to="/events"
              className={`${buttonClasses("primary")} mt-7 w-full justify-center`}
            >
              Explore events
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </>
        ) : (
          <>
            <span className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-brand/10 text-brand">
              <XCircle className="size-9" aria-hidden="true" />
            </span>

            <p className="mt-6 text-xs font-bold tracking-[0.2em] text-brand uppercase">
              Verification unsuccessful
            </p>

            <h2 className="mt-3 text-xl font-black text-fg">
              We couldn't verify your email.
            </h2>

            <p className="mt-3 text-sm leading-7 text-muted">
              {message}
            </p>

            <div className="mt-6 rounded-xl border border-line bg-ink/50 p-4 text-left">
              <div className="flex items-start gap-3">
                <MailCheck
                  className="mt-0.5 size-5 shrink-0 text-brand"
                  aria-hidden="true"
                />
                <p className="text-xs leading-6 text-muted">
                  Sign in and use the resend verification link at the top of
                  the page to request another email.
                </p>
              </div>
            </div>

            <Link
              to="/login"
              className={`${buttonClasses("secondary")} mt-7 w-full justify-center`}
            >
              Sign in
            </Link>
          </>
        )}
      </Card>
    </AuthShell>
  );
}

/*
 * END OF FILE: frontend/src/pages/public/VerifyEmail.tsx
 */