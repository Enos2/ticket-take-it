/*
 * PROJECT: Ticket Take It
 * PATH: frontend/src/pages/public/Register.tsx
 * STATUS: CINEMATIC 2.2 REDESIGN
 * PURPOSE: Register new customers and organisers.
 * DETAILED EXPLANATION:
 * - Preserves the existing registration method and payload.
 * - Preserves all server-aligned password requirements.
 * - Preserves email typo suggestions and optional phone number.
 * - Preserves mandatory acceptance of Terms and Privacy Policy.
 * - Improves visual hierarchy and responsive form presentation.
 */

import { useState } from "react";
import type { FormEvent } from "react";
import { Link, Navigate } from "react-router-dom";
import { Check, Circle, UserRoundPlus } from "lucide-react";

import AuthShell from "../../components/AuthShell";
import Alert from "../../components/ui/Alert";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import { Field, PasswordField } from "../../components/ui/Field";

import { errorMessage } from "../../lib/api";
import { useAuth } from "../../lib/authStore";
import { cx } from "../../lib/cx";
import { suggestEmail } from "../../lib/emailTypo";
import { useTitle } from "../../lib/useTitle";

const RULES = [
  {
    label: "At least 8 characters",
    test: (password: string) => password.length >= 8,
  },
  {
    label: "An uppercase letter",
    test: (password: string) => /[A-Z]/.test(password),
  },
  {
    label: "A lowercase letter",
    test: (password: string) => /[a-z]/.test(password),
  },
  {
    label: "A number",
    test: (password: string) => /[0-9]/.test(password),
  },
  {
    label: "At most 72 bytes",
    test: (password: string) =>
      new TextEncoder().encode(password).length <= 72,
  },
];

const link =
  "font-semibold text-brand underline-offset-4 transition-colors hover:text-fg hover:underline";

export default function Register() {
  useTitle("Create account");

  const status = useAuth((s) => s.status);
  const register = useAuth((s) => s.register);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (status === "authenticated") {
    return <Navigate to="/" replace />;
  }

  const passwordOk = RULES.every((rule) => rule.test(password));
  const canSubmit =
    fullName.trim().length >= 2 &&
    email.includes("@") &&
    passwordOk &&
    agreed;

  const suggestion = suggestEmail(email);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;

    setError(null);
    setBusy(true);

    try {
      await register({
        fullName: fullName.trim(),
        email: email.trim(),
        password,
        phone: phone.trim() || undefined,
        acceptedTerms: true,
      });
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  return (
    <AuthShell
      title="Join the experience."
      intro="Create your account and get closer to the events you want to be part of."
    >
      <Card className="overflow-hidden border-white/10 bg-panel p-6 sm:p-8">
        <div className="mb-6 flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-xl bg-brand/10 text-brand">
            <UserRoundPlus className="size-5" aria-hidden="true" />
          </span>
          <div>
            <p className="font-bold text-fg">Create your account</p>
            <p className="mt-1 text-xs text-muted">
              Your details stay connected to your bookings.
            </p>
          </div>
        </div>

        <form onSubmit={onSubmit} className="space-y-5" noValidate>
          {error ? <Alert>{error}</Alert> : null}

          <Field
            label="Full name"
            autoComplete="name"
            placeholder="Your full name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            required
            autoFocus
          />

          <div>
            <Field
              label="Email address"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            {suggestion ? (
              <p className="mt-2 text-xs text-muted">
                Did you mean{" "}
                <button
                  type="button"
                  className={link}
                  onClick={() => setEmail(suggestion)}
                >
                  {suggestion}
                </button>
                ?
              </p>
            ) : null}
          </div>

          <Field
            label="Phone number"
            type="tel"
            autoComplete="tel"
            placeholder="0712 345 678 (optional)"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />

          <div>
            <PasswordField
              label="Create a password"
              autoComplete="new-password"
              placeholder="Create a secure password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />

            <div className="mt-4 rounded-xl border border-line bg-ink/60 p-4">
              <p className="mb-3 text-xs font-bold tracking-wider text-muted uppercase">
                Password requirements
              </p>

              <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {RULES.map((rule) => {
                  const ok = rule.test(password);

                  return (
                    <li
                      key={rule.label}
                      className={cx(
                        "flex items-center gap-2 text-xs transition-colors",
                        ok ? "text-ok" : "text-muted",
                      )}
                    >
                      {ok ? (
                        <Check
                          className="size-3.5 shrink-0"
                          aria-hidden="true"
                        />
                      ) : (
                        <Circle
                          className="size-3.5 shrink-0"
                          aria-hidden="true"
                        />
                      )}
                      {rule.label}
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>

          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-line bg-ink/40 p-4 text-sm text-muted">
            <input
              type="checkbox"
              checked={agreed}
              onChange={(e) => setAgreed(e.target.checked)}
              className="mt-0.5 size-4 shrink-0 accent-brand"
            />
            <span className="leading-6">
              I agree to the{" "}
              <Link to="/terms" target="_blank" className={link}>
                Terms of Service
              </Link>{" "}
              and have read the{" "}
              <Link to="/privacy" target="_blank" className={link}>
                Privacy Policy
              </Link>
              .
            </span>
          </label>

          <Button
            type="submit"
            size="lg"
            className="w-full justify-center"
            loading={busy}
            disabled={!canSubmit}
          >
            Create account
          </Button>
        </form>
      </Card>

      <div className="mt-7 text-center text-sm text-muted">
        Already have an account?{" "}
        <Link to="/login" className={link}>
          Sign in
        </Link>
      </div>
    </AuthShell>
  );
}

/*
 * END OF FILE: frontend/src/pages/public/Register.tsx
 */