
/*
 * PROJECT: Ticket Take It
 * PATH: frontend/src/pages/admin/AdminSystem.tsx
 * STATUS: Platform reliability control-centre redesign
 * PURPOSE: Give administrators a clear operational view of system health.
 * DETAILED EXPLANATION:
 * - Preserves the existing system health endpoint and response contract.
 * - Retains automatic refresh and failed-email retry functionality.
 * - Highlights database availability, server uptime and service status.
 * - Makes stale and failed background jobs easier to identify.
 * - Does not expose infrastructure controls that the API does not provide.
 * - Uses the dedicated black, white and electric orange admin identity.
 */

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Clock3,
  Database,
  Mail,
  Server,
  ShieldCheck,
  XCircle,
  Zap,
} from "lucide-react";

import Alert from "../../components/ui/Alert";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import { PageSpinner } from "../../components/ui/Spinner";

import { api, errorMessage } from "../../lib/api";
import { formatDateTime } from "../../lib/format";
import type { SystemHealth } from "../../lib/systemTypes";
import { useTitle } from "../../lib/useTitle";

const JOB_NAME: Record<string, string> = {
  releaseExpiredOrders: "Release unpaid reservations",
  reconcilePayments: "Check pending payments",
  reconcileLedger: "Post sales to the ledger",
  processEmailOutbox: "Retry failed emails",
  sendEventReminders: "Send event reminders",
  cleanupExpiredTokens: "Clear expired sign-in links",
};

function ago(iso: string | null): string {
  if (!iso) return "Never";

  const seconds = Math.max(
    0,
    Math.round((Date.now() - new Date(iso).getTime()) / 1000),
  );

  if (seconds < 60) return `${seconds}s ago`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)} min ago`;
  if (seconds < 86_400) return `${Math.floor(seconds / 3600)} h ago`;

  return `${Math.floor(seconds / 86_400)} d ago`;
}

function uptime(seconds: number): string {
  if (seconds < 3600) return `${Math.floor(seconds / 60)} min`;
  if (seconds < 86_400) return `${Math.floor(seconds / 3600)} h`;

  return `${Math.floor(seconds / 86_400)} d`;
}

function Status({
  ok,
  children,
}: {
  ok: boolean;
  children: string;
}) {
  return (
    <span className="inline-flex items-center gap-2">
      {ok ? (
        <CheckCircle2
          className="size-4 text-[#FF5A1F]"
          aria-hidden="true"
        />
      ) : (
        <XCircle
          className="size-4 text-red-400"
          aria-hidden="true"
        />
      )}
      <span className={ok ? "text-white/75" : "text-red-300"}>
        {children}
      </span>
    </span>
  );
}

function Metric({
  icon: Icon,
  label,
  value,
  detail,
  warning = false,
}: {
  icon: typeof Database;
  label: string;
  value: string;
  detail: string;
  warning?: boolean;
}) {
  return (
    <Card className="border-white/10 bg-white/3 p-5">
      <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-white/40">
        <Icon className="size-4 text-[#FF5A1F]" aria-hidden="true" />
        {label}
      </div>
      <p
        className={`mt-3 text-2xl font-black ${
          warning ? "text-[#FF5A1F]" : "text-white"
        }`}
      >
        {value}
      </p>
      <p className="mt-1 text-xs text-white/40">{detail}</p>
    </Card>
  );
}

export default function AdminSystem() {
  useTitle("System");

  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const health = useQuery({
    queryKey: ["admin-system"],
    queryFn: () => api.get<SystemHealth>("/system/health"),
    refetchInterval: 30_000,
  });

  const retry = useMutation({
    mutationFn: (id: string) =>
      api.post(`/system/emails/${id}/retry`),
    onSuccess: () => {
      setError(null);
      setNotice("The email has been queued for another delivery attempt.");
      void queryClient.invalidateQueries({
        queryKey: ["admin-system"],
      });
    },
    onError: (err) => {
      setNotice(null);
      setError(errorMessage(err));
    },
  });

  if (health.isPending) return <PageSpinner />;

  if (health.isError) {
    return (
      <div className="space-y-4">
        <Alert>{errorMessage(health.error)}</Alert>
        <Button
          variant="secondary"
          onClick={() => void health.refetch()}
        >
          Try again
        </Button>
      </div>
    );
  }

  const h = health.data;
  const stuck = h.jobs.filter((job) => job.stale);
  const failedJobs = h.jobs.filter((job) => Boolean(job.lastError));
  const email = h.email;
  const production = h.server.environment === "production";
  const unhealthyServices = [
    !h.services.paystack,
    !h.services.mpesa,
    !h.services.email,
    !h.services.monitoring,
  ].filter(Boolean).length;

  const healthy =
    h.database.ok &&
    stuck.length === 0 &&
    failedJobs.length === 0 &&
    unhealthyServices === 0;

  return (
    <div className="space-y-7">
      <section className="rounded-2xl border border-white/10 bg-black p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2 text-[#FF5A1F]">
              <Activity className="size-4" aria-hidden="true" />
              <span className="text-[10px] font-black uppercase tracking-[0.2em]">
                Infrastructure and reliability
              </span>
            </div>

            <h2 className="mt-3 text-2xl font-black tracking-tight text-white sm:text-3xl">
              System operations
            </h2>

            <p className="mt-2 text-sm leading-6 text-white/50">
              Monitor platform dependencies, background processing,
              email delivery and service availability.
            </p>
          </div>

          <div className="rounded-xl border border-white/10 bg-white/3 px-4 py-3">
            <p className="text-[10px] font-bold uppercase tracking-widest text-white/40">
              Overall status
            </p>
            <p className="mt-2 flex items-center gap-2 text-sm font-bold">
              {healthy ? (
                <>
                  <CheckCircle2
                    className="size-4 text-[#FF5A1F]"
                    aria-hidden="true"
                  />
                  <span className="text-white">Healthy</span>
                </>
              ) : (
                <>
                  <AlertTriangle
                    className="size-4 text-[#FF5A1F]"
                    aria-hidden="true"
                  />
                  <span className="text-[#FF5A1F]">
                    Attention required
                  </span>
                </>
              )}
            </p>
          </div>
        </div>
      </section>

      {healthy ? (
        <Alert variant="success">
          All monitored dependencies and background jobs currently
          report healthy status.
        </Alert>
      ) : (
        <Alert>
          One or more monitored components require attention. Review
          the status cards and job history below.
        </Alert>
      )}

      {error ? <Alert>{error}</Alert> : null}
      {notice ? <Alert variant="success">{notice}</Alert> : null}

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Metric
          icon={Database}
          label="Database"
          value={h.database.ok ? "Connected" : "Unavailable"}
          detail={`${h.database.latencyMs} ms response time`}
          warning={!h.database.ok}
        />

        <Metric
          icon={Server}
          label="Application server"
          value="Online"
          detail={`Uptime ${uptime(h.server.uptimeSeconds)}`}
        />

        <Metric
          icon={Mail}
          label="Email queue"
          value={email ? `${email.pending} waiting` : "Unknown"}
          detail={
            email
              ? `${email.sent24h} sent in 24 hours`
              : "Queue information unavailable"
          }
          warning={!email || email.pending > 0}
        />

        <Metric
          icon={Zap}
          label="Background jobs"
          value={`${stuck.length} stalled`}
          detail={`${h.jobs.length} monitored jobs`}
          warning={stuck.length > 0 || failedJobs.length > 0}
        />
      </section>

      <section className="space-y-4">
        <div className="border-b border-white/10 pb-4">
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#FF5A1F]">
            Dependency monitoring
          </p>
          <h3 className="mt-1 text-xl font-black text-white">
            Connected services
          </h3>
        </div>

        <Card className="border-white/10 bg-white/2 p-5 sm:p-6">
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-4 sm:border-0 sm:pb-0">
              <div>
                <p className="font-semibold text-white">Paystack</p>
                <p className="mt-1 text-xs text-white/40">
                  Card and supported payment processing
                </p>
              </div>
              <Status ok={h.services.paystack}>
                {h.services.paystack ? "Enabled" : "Disabled"}
              </Status>
            </div>

            <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-4 sm:border-0 sm:pb-0">
              <div>
                <p className="font-semibold text-white">M-Pesa</p>
                <p className="mt-1 text-xs text-white/40">
                  Mobile money payment integration
                </p>
              </div>
              <Status ok={h.services.mpesa}>
                {h.services.mpesa ? "Enabled" : "Disabled"}
              </Status>
            </div>

            <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-4 sm:border-0 sm:pb-0">
              <div>
                <p className="font-semibold text-white">Email delivery</p>
                <p className="mt-1 text-xs text-white/40">
                  Ticket, account and notification emails
                </p>
              </div>
              <Status ok={h.services.email}>
                {h.services.email ? "Enabled" : "Disabled"}
              </Status>
            </div>

            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="font-semibold text-white">Error monitoring</p>
                <p className="mt-1 text-xs text-white/40">
                  Application error reporting
                </p>
              </div>
              <Status ok={h.services.monitoring}>
                {h.services.monitoring ? "Enabled" : "Disabled"}
              </Status>
            </div>
          </div>
        </Card>

        <Card className="border-white/10 bg-white/2 p-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-white/40">
                Runtime environment
              </p>
              <p className="mt-2 font-semibold text-white">
                {h.server.environment}
              </p>
              <p className="mt-1 text-xs text-white/40">
                Node {h.server.nodeVersion}
              </p>
            </div>

            <Badge tone={production ? "brand" : "neutral"}>
              {production ? "Production" : "Non-production"}
            </Badge>
          </div>
        </Card>
      </section>

      {production && (!h.services.email || !h.services.monitoring) ? (
        <Alert variant="info">
          {!h.services.email
            ? "Email is disabled, so customers may not receive tickets or account messages. "
            : ""}
          {!h.services.monitoring
            ? "Error monitoring is disabled, so application failures may only appear in server logs."
            : ""}
        </Alert>
      ) : null}

      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-white/10 pb-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#FF5A1F]">
              Automated processing
            </p>
            <h3 className="mt-1 text-xl font-black text-white">
              Background jobs
            </h3>
            <p className="mt-1 text-sm text-white/45">
              Last execution, runtime and failure information.
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs text-white/40">
            <Clock3 className="size-4 text-[#FF5A1F]" aria-hidden="true" />
            Refreshes every 30 seconds
          </div>
        </div>

        <Card className="overflow-x-auto border-white/10 bg-white/2">
          <table className="w-full min-w-190 text-left text-sm">
            <thead>
              <tr className="border-b border-white/10 bg-white/3 text-[10px] uppercase tracking-wider text-white/40">
                <th className="px-5 py-4 font-bold">Job</th>
                <th className="px-5 py-4 font-bold">Last run</th>
                <th className="px-5 py-4 text-right font-bold">Duration</th>
                <th className="px-5 py-4 text-right font-bold">Runs</th>
                <th className="px-5 py-4 font-bold">Status</th>
              </tr>
            </thead>

            <tbody>
              {h.jobs.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-5 py-7 text-sm text-white/45"
                  >
                    No jobs reported. Background jobs run inside the
                    server process, so this table may be empty while
                    running tests locally.
                  </td>
                </tr>
              ) : (
                h.jobs.map((job) => (
                  <tr
                    key={job.name}
                    className="border-b border-white/10 align-top last:border-0"
                  >
                    <td className="px-5 py-4 font-semibold text-white">
                      {JOB_NAME[job.name] ?? job.name}
                    </td>

                    <td className="px-5 py-4 text-white/50">
                      {ago(job.lastFinishedAt)}
                    </td>

                    <td className="px-5 py-4 text-right tabular-nums text-white/50">
                      {job.lastDurationMs === null
                        ? "—"
                        : `${job.lastDurationMs} ms`}
                    </td>

                    <td className="px-5 py-4 text-right tabular-nums text-white/55">
                      {job.runs}
                      {job.failures > 0 ? (
                        <span className="mt-1 block text-xs text-[#FF5A1F]">
                          {job.failures} failed
                        </span>
                      ) : null}
                    </td>

                    <td className="px-5 py-4">
                      {job.lastError ? (
                        <>
                          <Badge tone="brand">Last run failed</Badge>
                          <p className="mt-2 max-w-sm text-xs leading-5 text-white/45">
                            {job.lastError}
                          </p>
                        </>
                      ) : job.stale ? (
                        <Badge tone="brand">Looks stalled</Badge>
                      ) : job.running ? (
                        <Badge tone="gold">Running</Badge>
                      ) : (
                        <Badge tone="ok">Healthy</Badge>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </Card>
      </section>

      <section className="space-y-4">
        <div className="border-b border-white/10 pb-4">
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#FF5A1F]">
            Delivery operations
          </p>
          <h3 className="mt-1 text-xl font-black text-white">
            Failed email deliveries
          </h3>
          <p className="mt-1 text-sm text-white/45">
            Review recent failures and request another delivery attempt.
          </p>
        </div>

        {!email || email.recentFailures.length === 0 ? (
          <Card className="border-white/10 bg-white/2 p-6">
            <div className="flex items-center gap-3">
              <CheckCircle2
                className="size-5 text-[#FF5A1F]"
                aria-hidden="true"
              />
              <div>
                <p className="font-semibold text-white">
                  No recent failed deliveries
                </p>
                <p className="mt-1 text-sm text-white/45">
                  Failed emails are retried automatically before they
                  appear in this list.
                </p>
              </div>
            </div>
          </Card>
        ) : (
          <ul className="space-y-3">
            {email.recentFailures.map((failure) => (
              <li key={failure.id}>
                <Card className="border-white/10 bg-white/2 p-5">
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone="brand">Delivery failed</Badge>
                        <span className="text-xs text-white/40">
                          {failure.attempts}{" "}
                          {failure.attempts === 1
                            ? "attempt"
                            : "attempts"}
                        </span>
                      </div>

                      <p className="mt-3 break-all font-semibold text-white">
                        {failure.subject}
                      </p>

                      <p className="mt-1 break-all text-sm text-white/45">
                        To {failure.toEmail}
                      </p>

                      <p className="mt-1 text-xs text-white/35">
                        {formatDateTime(failure.createdAt)}
                      </p>

                      {failure.lastError ? (
                        <p className="mt-3 text-xs leading-5 text-[#FF5A1F]">
                          {failure.lastError}
                        </p>
                      ) : null}
                    </div>

                    <Button
                      size="sm"
                      loading={
                        retry.isPending &&
                        retry.variables === failure.id
                      }
                      disabled={retry.isPending}
                      onClick={() => {
                        setError(null);
                        setNotice(null);
                        retry.mutate(failure.id);
                      }}
                    >
                      Retry delivery
                    </Button>
                  </div>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </section>

      <p className="border-t border-white/10 pt-4 text-xs text-white/35">
        This dashboard refreshes automatically every 30 seconds.
        Status reflects the latest information returned by the server.
      </p>
    </div>
  );
}

/*
 * END OF FILE: frontend/src/pages/admin/AdminSystem.tsx
 */
