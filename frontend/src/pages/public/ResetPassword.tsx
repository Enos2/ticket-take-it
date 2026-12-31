/*
 * PROJECT: Ticket Take It
 * PATH: frontend/src/pages/public/ResetPassword.tsx
 * STATUS: CINEMATIC 2.2 REDESIGN
 * PURPOSE: Allow users to securely choose a replacement password.
 * DETAILED EXPLANATION:
 * - Preserves the existing reset-password API and token handling.
 * - Preserves the password rules enforced by the server.
 * - Preserves confirmation and mismatch validation.
 * - Preserves the missing-token state and successful completion state.
 * - Does not change session invalidation or password security behaviour.
 */

import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  KeyRound,
  ShieldCheck,
} from "lucide-react";

import AuthShell from "../../components/AuthShell";
import Alert from "../../components/ui/Alert";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import { PasswordField } from "../../components/ui/Field";

import { buttonClasses } from "../../components/ui/styles";
import { api, errorMessage } from "../../lib/api";
import { useTitle } from "../../lib/useTitle";

const passwordProblem = (password: string): string | null => {
  if (password.length < 8) return "Use at least 8 characters";
  if (!/[A-Z]/.test(password)) return "Add an uppercase letter";
  if (!/[a-z]/.test(password)) return "Add a lowercase letter";
  if (!/[0-9]/.test(password)) return "Add a number";

  if (new TextEncoder().encode(password).length > 72) {
    return "Use at most 72 bytes";
  }

  return null;
};

export default function ResetPassword() {
  useTitle("Choose a new password");

  const [params] = useSearchParams();
  const token = params.get("token");

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const problem = password ? passwordProblem(password) : null;
  const mismatch = confirm.length > 0 && confirm !== password;

  const canSubmit =
    Boolean(token) &&
    password.length > 0 &&
    !problem &&
    confirm === password;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();

    if (!token || !canSubmit) return;

    setError(null);
    setBusy(true);

    try {
      await api.post(
        "/auth/reset-password",
        { token, password },
        { auth: false },
      );

      setDone(true);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  if (!token) {
    return (
      <AuthShell
        title="We need a new link."
        intro="The password reset address is incomplete or missing its security token."
      >
        <Card className="border-white/10 bg-panel p-7 sm:p-8">
          <span className="flex size-12 items-center justify-center rounded-xl bg-brand/10 text-brand">
            <KeyRound className="size-6" aria-hidden="true" />
          </span>

          <h2 className="mt-5 text-lg font-bold text-fg">
            Reset link unavailable
          </h2>

          <p className="mt-2 text-sm leading-7 text-muted">
            Open the original link from your email again, or request a new
            password reset link.
          </p>

          <Link
            to="/forgot-password"
            className={`${buttonClasses("primary")} mt-6 w-full justify-center`}
          >
            Request a new link
          </Link>
        </Card>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Create a new password."
      intro="Choose a strong password to secure your Ticket Take It account."
    >
      <Card className="overflow-hidden border-white/10 bg-panel p-6 sm:p-8">
        {done ? (
          <div className="py-3 text-center">
            <span className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-ok/10 text-ok">
              <CheckCircle2 className="size-9" aria-hidden="true" />
            </span>

            <p className="mt-6 text-xs font-bold tracking-[0.2em] text-ok uppercase">
              Password updated
            </p>

            <h2 className="mt-3 text-2xl font-black text-fg">
              You're back in control.
            </h2>

            <p className="mt-3 text-sm leading-7 text-muted">
              Your password has been updated. You can now sign in using your
              new credentials.
            </p>

            <Link
              to="/login"
              className={`${buttonClasses("primary")} mt-7 w-full justify-center`}
            >
              Sign in
            </Link>
          </div>
        ) : (
          <>
            <div className="mb-7 flex items-center gap-3">
              <span className="flex size-11 items-center justify-center rounded-xl bg-brand/10 text-brand">
                <KeyRound className="size-5" aria-hidden="true" />
              </span>
              <div>
                <p className="font-bold text-fg">Secure your account</p>
                <p className="mt-1 text-xs text-muted">
                  Choose a password you haven't used here before.
                </p>
              </div>
            </div>

            <form onSubmit={onSubmit} className="space-y-5" noValidate>
              {error ? <Alert>{error}</Alert> : null}

              <PasswordField
                label="New password"
                autoComplete="new-password"
                placeholder="Enter your new password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                error={problem ?? undefined}
                hint="At least 8 characters, including uppercase, lowercase and a number."
                required
                autoFocus
              />

              <PasswordField
                label="Confirm new password"
                autoComplete="new-password"
                placeholder="Enter the password again"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                error={mismatch ? "The passwords don't match" : undefined}
                required
              />

              <div className="rounded-xl border border-line bg-ink/50 p-4">
                <div className="flex items-start gap-3">
                  <ShieldCheck
                    className="mt-0.5 size-5 shrink-0 text-brand"
                    aria-hidden="true"
                  />
                  <p className="text-xs leading-6 text-muted">
                    Saving your new password will sign you out of other
                    sessions, helping protect your account.
                  </p>
                </div>
              </div>

              <Button
                type="submit"
                size="lg"
                className="w-full justify-center"
                loading={busy}
                disabled={!canSubmit}
              >
                Save new password
              </Button>
            </form>
          </>
        )}
      </Card>

      {!done ? (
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
 * END OF FILE: frontend/src/pages/public/ResetPassword.tsx
 */