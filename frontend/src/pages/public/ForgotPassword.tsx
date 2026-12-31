/*
 * PROJECT: Ticket Take It
 * PATH: frontend/src/pages/public/ForgotPassword.tsx
 * STATUS: CINEMATIC 2.2 REDESIGN
 * PURPOSE: Allow users to request a password reset link.
 * DETAILED EXPLANATION:
 * - Preserves the existing forgot-password API request.
 * - Preserves generic success messaging to avoid revealing account existence.
 * - Preserves the one-hour reset-link expiry information.
 * - Improves the request and confirmation states.
 */

import { useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, MailCheck, ShieldCheck } from "lucide-react";

import AuthShell from "../../components/AuthShell";
import Alert from "../../components/ui/Alert";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import { Field } from "../../components/ui/Field";

import { api, errorMessage } from "../../lib/api";
import { useTitle } from "../../lib/useTitle";

export default function ForgotPassword() {
  useTitle("Reset password");

  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();

    setError(null);
    setBusy(true);

    try {
      await api.post(
        "/auth/forgot-password",
        { email: email.trim() },
        { auth: false },
      );

      setSent(true);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell
      title="Let's get you back in."
      intro="Forgot your password? Enter your email address and we'll help you regain access."
    >
      <Card className="overflow-hidden border-white/10 bg-panel p-6 sm:p-8">
        {sent ? (
          <div className="py-3 text-center">
            <span className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-ok/10 text-ok">
              <MailCheck className="size-8" aria-hidden="true" />
            </span>

            <p className="mt-6 text-xs font-bold tracking-[0.2em] text-ok uppercase">
              Request submitted
            </p>

            <h2 className="mt-3 text-2xl font-black text-fg">
              Check your inbox.
            </h2>

            <p className="mt-3 text-sm leading-7 text-muted">
              If an account exists for{" "}
              <span className="font-semibold text-fg">
                {email.trim()}
              </span>
              , a password reset link is on its way. The link expires in one
              hour.
            </p>

            <div className="mt-6 rounded-xl border border-line bg-ink/50 p-4 text-left">
              <div className="flex items-start gap-3">
                <ShieldCheck
                  className="mt-0.5 size-5 shrink-0 text-brand"
                  aria-hidden="true"
                />
                <p className="text-xs leading-6 text-muted">
                  For your security, we do not disclose whether an email
                  address is registered on the platform.
                </p>
              </div>
            </div>

            <Link
              to="/login"
              className="mt-7 inline-flex items-center gap-2 text-sm font-bold text-brand transition-colors hover:text-fg"
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              Return to sign in
            </Link>
          </div>
        ) : (
          <>
            <div className="mb-7 flex items-center gap-3">
              <span className="flex size-11 items-center justify-center rounded-xl bg-brand/10 text-brand">
                <MailCheck className="size-5" aria-hidden="true" />
              </span>
              <div>
                <p className="font-bold text-fg">Password recovery</p>
                <p className="mt-1 text-xs text-muted">
                  We'll send a secure reset link.
                </p>
              </div>
            </div>

            <form onSubmit={onSubmit} className="space-y-5" noValidate>
              {error ? <Alert>{error}</Alert> : null}

              <Field
                label="Email address"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoFocus
              />

              <Button
                type="submit"
                size="lg"
                className="w-full justify-center"
                loading={busy}
                disabled={!email.includes("@")}
              >
                Send reset link
              </Button>
            </form>
          </>
        )}
      </Card>

      {!sent ? (
        <div className="mt-7 text-center">
          <Link
            to="/login"
            className="inline-flex items-center gap-2 text-sm font-semibold text-muted transition-colors hover:text-brand"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Back to sign in
          </Link>
        </div>
      ) : null}
    </AuthShell>
  );
}

/*
 * END OF FILE: frontend/src/pages/public/ForgotPassword.tsx
 */