/*
 * PROJECT: Ticket Take It
 * PATH: frontend/src/pages/public/Login.tsx
 * STATUS: CINEMATIC 2.2 REDESIGN
 * PURPOSE: Authenticate existing customers and organisers.
 * DETAILED EXPLANATION:
 * - Preserves the existing authentication store and login method.
 * - Preserves two-factor authentication and recovery-code support.
 * - Preserves redirecting users to their original destination.
 * - Improves form hierarchy, spacing and visual feedback.
 * - Does not change authentication endpoints or security rules.
 */

import { useState } from "react";
import type { FormEvent } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { ArrowLeft, ShieldCheck } from "lucide-react";

import AuthShell from "../../components/AuthShell";
import Alert from "../../components/ui/Alert";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import { Field, PasswordField } from "../../components/ui/Field";

import { errorMessage } from "../../lib/api";
import { useAuth } from "../../lib/authStore";
import { useTitle } from "../../lib/useTitle";

export default function Login() {
  useTitle("Sign in");

  const status = useAuth((s) => s.status);
  const login = useAuth((s) => s.login);
  const completeTwoFactor = useAuth((s) => s.completeTwoFactor);

  const location = useLocation();
  const from =
    (location.state as { from?: string } | null)?.from ?? "/";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [challenge, setChallenge] = useState<string | null>(null);
  const [useRecovery, setUseRecovery] = useState(false);
  const [code, setCode] = useState("");

  if (status === "authenticated") {
    return <Navigate to={from} replace />;
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);

    try {
      const outcome = await login(email.trim(), password);

      if (outcome.kind === "second-step") {
        setChallenge(outcome.challengeToken);
        setBusy(false);
      }
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  async function onSubmitCode(e: FormEvent) {
    e.preventDefault();
    if (!challenge) return;

    setError(null);
    setBusy(true);

    try {
      await completeTwoFactor(
        challenge,
        useRecovery
          ? { recoveryCode: code.trim() }
          : { code: code.trim() },
      );
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  function backToPassword() {
    setChallenge(null);
    setCode("");
    setUseRecovery(false);
    setError(null);
    setPassword("");
  }

  if (challenge) {
    return (
      <AuthShell
        title="Verify it's you"
        intro={
          useRecovery
            ? "Enter one of the recovery codes you saved when you enabled two-factor authentication."
            : "Open your authenticator app and enter the six-digit security code."
        }
      >
        <Card className="overflow-hidden border-white/10 bg-panel p-6 sm:p-8">
          <div className="mb-7 flex items-center gap-3">
            <span className="flex size-11 items-center justify-center rounded-xl bg-brand/10 text-brand">
              <ShieldCheck className="size-5" aria-hidden="true" />
            </span>
            <div>
              <p className="font-bold text-fg">Two-step verification</p>
              <p className="mt-1 text-xs text-muted">
                Additional account protection
              </p>
            </div>
          </div>

          <form onSubmit={onSubmitCode} className="space-y-5" noValidate>
            {error ? <Alert>{error}</Alert> : null}

            <Field
              label={useRecovery ? "Recovery code" : "Six-digit code"}
              value={code}
              onChange={(e) =>
                setCode(
                  useRecovery
                    ? e.target.value
                    : e.target.value.replace(/\D/g, "").slice(0, 6),
                )
              }
              inputMode={useRecovery ? "text" : "numeric"}
              autoComplete="one-time-code"
              maxLength={useRecovery ? 20 : 6}
              placeholder={useRecovery ? "xxxxx-xxxxx" : "123456"}
              autoFocus
              required
            />

            <Button
              type="submit"
              size="lg"
              className="w-full"
              loading={busy}
              disabled={
                useRecovery
                  ? code.trim().length < 8
                  : code.length !== 6
              }
            >
              Verify and sign in
            </Button>
          </form>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5 text-sm">
            <button
              type="button"
              className="font-semibold text-brand transition-colors hover:text-fg"
              onClick={() => {
                setUseRecovery((value) => !value);
                setCode("");
                setError(null);
              }}
            >
              {useRecovery
                ? "Use authenticator app"
                : "Use a recovery code"}
            </button>

            <button
              type="button"
              className="inline-flex items-center gap-1.5 text-muted transition-colors hover:text-fg"
              onClick={backToPassword}
            >
              <ArrowLeft className="size-3.5" aria-hidden="true" />
              Back
            </button>
          </div>
        </Card>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Welcome back."
      intro="Sign in to continue discovering events and managing your tickets."
    >
      <Card className="overflow-hidden border-white/10 bg-panel p-6 sm:p-8">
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

          <PasswordField
            label="Password"
            autoComplete="current-password"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          <div className="flex justify-end">
            <Link
              to="/forgot-password"
              className="text-sm font-semibold text-brand transition-colors hover:text-fg"
            >
              Forgot password?
            </Link>
          </div>

          <Button
            type="submit"
            size="lg"
            className="w-full justify-center"
            loading={busy}
            disabled={!email.trim() || !password}
          >
            Sign in
          </Button>
        </form>
      </Card>

      <div className="mt-7 rounded-xl border border-line bg-white/2.5 p-4 text-center">
        <p className="text-sm text-muted">
          Don't have an account yet?{" "}
          <Link
            to="/register"
            className="font-bold text-brand transition-colors hover:text-fg"
          >
            Create an account
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}

/*
 * END OF FILE: frontend/src/pages/public/Login.tsx
 */