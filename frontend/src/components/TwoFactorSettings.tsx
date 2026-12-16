// ==========================================
// FILE: frontend/src/components/TwoFactorSettings.tsx
// PURPOSE: Turn two-factor sign-in on or off, and make new recovery codes.
// ==========================================
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ShieldCheck } from "lucide-react";
import { api, errorMessage } from "../lib/api";
import { useAuth } from "../lib/authStore";
import type { TwoFactorSetup, TwoFactorStatus } from "../lib/security";
import Alert from "./ui/Alert";
import Badge from "./ui/Badge";
import Button from "./ui/Button";
import Card from "./ui/Card";
import ConfirmDialog from "./ui/ConfirmDialog";
import { Field, PasswordField } from "./ui/Field";

type Action = "disable" | "new-codes";

// Shown once, right after two-factor is turned on or new codes are made.
function RecoveryCodes({ codes, onDone }: { codes: string[]; onDone: () => void }) {
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(codes.join("\n"));
      setCopied(true);
    } catch {
      setCopied(false); // the codes are on screen, so they can still be written down
    }
  }

  return (
    <div className="space-y-4">
      <Alert variant="success">Two-factor sign-in is on. Save these recovery codes now. They are shown only once.</Alert>
      <p className="text-sm text-muted">
        If you lose your phone, each code lets you sign in one time. Keep them somewhere safe, such as a password manager or on paper.
      </p>
      <ul className="grid grid-cols-2 gap-2 rounded-lg border border-line bg-panel-2 p-4 font-mono text-sm text-fg">
        {codes.map((c) => (
          <li key={c}>{c}</li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="secondary" size="sm" onClick={() => void copy()}>
          {copied ? "Copied" : "Copy codes"}
        </Button>
        <label className="flex items-center gap-2 text-sm text-fg">
          <input type="checkbox" checked={saved} onChange={(e) => setSaved(e.target.checked)} className="size-4 accent-gold" />I have saved these codes
        </label>
      </div>
      <Button disabled={!saved} onClick={onDone}>
        Done
      </Button>
    </div>
  );
}

export default function TwoFactorSettings() {
  const queryClient = useQueryClient();
  const reloadUser = useAuth((s) => s.reloadUser); // admins are held back until two-factor is on, so the profile must be read again
  const key = ["two-factor-status"];

  const status = useQuery({ queryKey: key, queryFn: () => api.get<TwoFactorStatus>("/auth/2fa/status") });

  const [setup, setSetup] = useState<TwoFactorSetup | null>(null);
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [newCodes, setNewCodes] = useState<string[] | null>(null);

  const [action, setAction] = useState<Action | null>(null);
  const [password, setPassword] = useState("");
  const [actionCode, setActionCode] = useState("");
  const [useRecovery, setUseRecovery] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const refresh = () => void queryClient.invalidateQueries({ queryKey: key });

  const start = useMutation({
    mutationFn: () => api.post<TwoFactorSetup>("/auth/2fa/setup"),
    onSuccess: (result) => {
      setSetup(result);
      setCode("");
      setError(null);
    },
    onError: (err) => setError(errorMessage(err)),
  });

  const enable = useMutation({
    mutationFn: () => api.post<{ recoveryCodes: string[] }>("/auth/2fa/enable", { code }),
    onSuccess: (result) => {
      setSetup(null);
      setNewCodes(result.recoveryCodes);
      setError(null);
      refresh();
      void reloadUser();
    },
    onError: (err) => setError(errorMessage(err)),
  });

  const factor = () => (useRecovery ? { recoveryCode: actionCode.trim() } : { code: actionCode.trim() });

  const confirm = useMutation({
    mutationFn: async () => {
      if (action === "disable") {
        await api.post("/auth/2fa/disable", { password, ...factor() });
        return null;
      }
      const result = await api.post<{ recoveryCodes: string[] }>("/auth/2fa/recovery-codes", { password, ...factor() });
      return result.recoveryCodes;
    },
    onSuccess: (codes) => {
      closeAction();
      if (codes) setNewCodes(codes);
      refresh();
      void reloadUser();
    },
    onError: (err) => setActionError(errorMessage(err)),
  });

  function openAction(next: Action) {
    setAction(next);
    setPassword("");
    setActionCode("");
    setUseRecovery(false);
    setActionError(null);
  }

  function closeAction() {
    setAction(null);
    setPassword("");
    setActionCode("");
    setActionError(null);
  }

  const data = status.data;

  return (
    <Card className="p-6">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-lg font-bold text-fg">Two-factor sign-in</h2>
        {data ? <Badge tone={data.enabled ? "ok" : "neutral"}>{data.enabled ? "On" : "Off"}</Badge> : null}
      </div>
      <p className="mt-1 text-sm text-muted">
        Adds a second step when you sign in: a 6 digit code from an authenticator app on your phone, such as Google Authenticator, Microsoft Authenticator or Authy. Even if
        someone learns your password, they cannot get in without your phone. We recommend it for organisers, who handle money.
      </p>

      <div className="mt-5 space-y-4">
        {status.isError ? <Alert>{errorMessage(status.error)}</Alert> : null}
        {error ? <Alert>{error}</Alert> : null}

        {newCodes ? (
          <RecoveryCodes codes={newCodes} onDone={() => setNewCodes(null)} />
        ) : setup ? (
          <div className="space-y-4">
            <ol className="list-decimal space-y-1 pl-5 text-sm text-muted">
              <li>Open your authenticator app and add a new account.</li>
              <li>Scan this picture, or type the key in by hand.</li>
              <li>Enter the 6 digit code the app shows, to confirm it works.</li>
            </ol>
            <div className="flex flex-wrap items-center gap-5">
              <img src={setup.qrDataUrl} alt="QR code to scan with your authenticator app" width={176} height={176} className="rounded-lg bg-white p-2" />
              <div className="min-w-0">
                <p className="text-xs tracking-wide text-muted uppercase">Key to type in by hand</p>
                <p className="mt-1 font-mono text-sm break-all text-fg select-all">{setup.secret}</p>
              </div>
            </div>
            <div className="flex max-w-xs items-end gap-2">
              <div className="flex-1">
                <Field
                  label="6 digit code"
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                />
              </div>
              <Button loading={enable.isPending} disabled={code.length !== 6} onClick={() => enable.mutate()}>
                Turn on
              </Button>
            </div>
            <Button variant="ghost" size="sm" onClick={() => setSetup(null)}>
              Cancel
            </Button>
          </div>
        ) : data?.enabled ? (
          <div className="space-y-4">
            <p className="flex items-center gap-2 text-sm text-fg">
              <ShieldCheck className="size-4 text-ok" aria-hidden="true" />
              {data.recoveryCodesLeft} of 8 recovery codes left.
            </p>
            {data.recoveryCodesLeft <= 2 ? <Alert variant="info">You are running low on recovery codes. Make new ones so you cannot get locked out.</Alert> : null}
            <div className="flex flex-wrap gap-3">
              <Button variant="secondary" onClick={() => openAction("new-codes")}>
                Make new recovery codes
              </Button>
              <Button variant="ghost" onClick={() => openAction("disable")}>
                Turn off
              </Button>
            </div>
          </div>
        ) : data ? (
          <Button loading={start.isPending} onClick={() => start.mutate()}>
            Set up two-factor sign-in
          </Button>
        ) : null}
      </div>

      <ConfirmDialog
        open={action !== null}
        title={action === "disable" ? "Turn off two-factor sign-in?" : "Make new recovery codes?"}
        confirmLabel={action === "disable" ? "Turn off" : "Make new codes"}
        danger={action === "disable"}
        loading={confirm.isPending}
        onConfirm={() => {
          if (!password) return setActionError("Enter your password.");
          if (!actionCode.trim()) return setActionError(useRecovery ? "Enter a recovery code." : "Enter the 6 digit code from your app.");
          setActionError(null);
          confirm.mutate();
        }}
        onCancel={closeAction}
      >
        <p>{action === "disable" ? "Your account will be protected by your password alone." : "Your old recovery codes will stop working."}</p>
        <div className="space-y-4 pt-2">
          {actionError ? <Alert>{actionError}</Alert> : null}
          <PasswordField label="Your password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          <Field
            label={useRecovery ? "Recovery code" : "6 digit code from your app"}
            value={actionCode}
            onChange={(e) => setActionCode(useRecovery ? e.target.value : e.target.value.replace(/\D/g, "").slice(0, 6))}
            inputMode={useRecovery ? "text" : "numeric"}
            autoComplete="one-time-code"
            maxLength={useRecovery ? 20 : 6}
          />
          <button
            type="button"
            className="text-sm text-gold underline-offset-4 hover:underline"
            onClick={() => {
              setUseRecovery((v) => !v);
              setActionCode("");
            }}
          >
            {useRecovery ? "Use my authenticator app" : "Use a recovery code instead"}
          </button>
        </div>
      </ConfirmDialog>
    </Card>
  );
}
// ==========================================
// END OF FILE: frontend/src/components/TwoFactorSettings.tsx
// ==========================================