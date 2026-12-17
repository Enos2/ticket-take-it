// ==========================================
// FILE: frontend/src/components/ActiveSessions.tsx
// PURPOSE: The devices signed in to the account, with a way to sign one or all the others out.
// ==========================================
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Laptop } from "lucide-react";
import { api, errorMessage } from "../lib/api";
import { formatDateTime } from "../lib/format";
import type { DeviceSession } from "../lib/security";
import { session } from "../lib/session";
import Alert from "./ui/Alert";
import Badge from "./ui/Badge";
import Button from "./ui/Button";
import Card from "./ui/Card";
import { PageSpinner } from "./ui/Spinner";

export default function ActiveSessions() {
  const queryClient = useQueryClient();
  const key = ["sessions"];
  const [error, setError] = useState<string | null>(null);

  // The refresh token goes in the body, so it never appears in a web address. It is how the server knows which device is this one.
  const query = useQuery({
    queryKey: key,
    queryFn: () => api.post<DeviceSession[]>("/auth/sessions/list", { refreshToken: session.getRefreshToken() ?? undefined }),
  });

  const refresh = () => void queryClient.invalidateQueries({ queryKey: key });

  const signOut = useMutation({
    mutationFn: (id: string) => api.delete(`/auth/sessions/${id}`),
    onSuccess: () => {
      setError(null);
      refresh();
    },
    onError: (err) => setError(errorMessage(err)),
  });

  const signOutOthers = useMutation({
    mutationFn: () => api.post("/auth/sessions/revoke-others", { refreshToken: session.getRefreshToken() }),
    onSuccess: () => {
      setError(null);
      refresh();
    },
    onError: (err) => setError(errorMessage(err)),
  });

  const sessions = query.data ?? [];
  const others = sessions.filter((s) => !s.current).length;

  return (
    <Card className="p-6">
      <h2 className="text-lg font-bold text-fg">Where you are signed in</h2>
      <p className="mt-1 text-sm text-muted">
        If you see a device you do not recognise, sign it out and change your password. A device that is signed out can stay open for up to 15 more minutes before it is
        fully locked out.
      </p>

      <div className="mt-5 space-y-4">
        {error ? <Alert>{error}</Alert> : null}
        {query.isError ? <Alert>{errorMessage(query.error)}</Alert> : null}

        {query.isPending ? (
          <PageSpinner />
        ) : (
          <ul className="space-y-3">
            {sessions.map((s) => (
              <li key={s.id} className="flex items-center gap-4 rounded-lg border border-line p-3">
                <Laptop className="size-5 shrink-0 text-muted" aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 text-sm font-medium text-fg">
                    {s.device}
                    {s.current ? <Badge tone="ok">This device</Badge> : null}
                  </p>
                  <p className="text-xs text-muted">
                    Last active {formatDateTime(s.lastActiveAt)}
                    {s.ip ? ` · ${s.ip}` : ""}
                  </p>
                </div>
                {s.current ? null : (
                  <Button size="sm" variant="ghost" loading={signOut.isPending && signOut.variables === s.id} onClick={() => signOut.mutate(s.id)}>
                    Sign out
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}

        {others > 0 ? (
          <Button variant="secondary" loading={signOutOthers.isPending} onClick={() => signOutOthers.mutate()}>
            Sign out all other devices
          </Button>
        ) : null}
      </div>
    </Card>
  );
}
// ==========================================
// END OF FILE: frontend/src/components/ActiveSessions.tsx
// ==========================================