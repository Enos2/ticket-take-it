/*
 * PROJECT: Ticket Take It
 * PATH: frontend/src/pages/admin/AdminAudit.tsx
 * STATUS: Administration audit and security history redesign
 * PURPOSE: Make platform actions, actors and security events easier to investigate.
 * DETAILED EXPLANATION:
 * - Establishes a dedicated audit investigation workspace.
 * - Highlights security-related entries in the loaded results.
 * - Preserves action-group filtering, debounced search and CSV export.
 * - Preserves actor, role, IP address, target and timestamp information.
 * - Preserves existing audit API contract and pagination.
 */

import { useState } from "react";
import {
  Activity,
  CalendarClock,
  Fingerprint,
  ScrollText,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";

import ExportCsvButton from "../../components/ExportCsvButton";
import Alert from "../../components/ui/Alert";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import EmptyState from "../../components/ui/EmptyState";
import { SelectField } from "../../components/ui/Field";
import SearchInput from "../../components/ui/SearchInput";
import { PageSpinner } from "../../components/ui/Spinner";

import { errorMessage } from "../../lib/api";
import { formatDateTime } from "../../lib/format";
import type { AuditRow } from "../../lib/systemTypes";
import { useAdminList } from "../../lib/useAdminList";
import { useDebouncedValue } from "../../lib/useDebounce";
import { useTitle } from "../../lib/useTitle";

const GROUPS = [
  { label: "Everything", value: "" },
  { label: "Events", value: "event." },
  { label: "Sellers", value: "seller." },
  { label: "Accounts", value: "user." },
  { label: "Orders and refunds", value: "order." },
  { label: "Payments", value: "payment." },
  { label: "Payouts", value: "payout." },
  { label: "Emails", value: "email." },
  { label: "Blocked attempts", value: "security." },
];

function isSecurityEntry(row: AuditRow): boolean {
  return (
    row.action.startsWith("security.") ||
    row.action.toLowerCase().includes("blocked")
  );
}

function Metric({
  label,
  value,
  detail,
  icon: Icon,
  warning = false,
}: {
  label: string;
  value: number;
  detail: string;
  icon: typeof ScrollText;
  warning?: boolean;
}) {
  return (
    <Card className="border-white/10 bg-white/3 p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/40">
            {label}
          </p>
          <p
            className={`mt-3 text-3xl font-black tabular-nums ${
              warning ? "text-[#FF5A1F]" : "text-white"
            }`}
          >
            {value}
          </p>
          <p className="mt-1 text-xs text-white/40">{detail}</p>
        </div>

        <span className="flex size-10 items-center justify-center rounded-xl border border-white/10 bg-black text-[#FF5A1F]">
          <Icon className="size-5" aria-hidden="true" />
        </span>
      </div>
    </Card>
  );
}

export default function AdminAudit() {
  useTitle("Audit log");

  const [search, setSearch] = useState("");
  const [group, setGroup] = useState("");
  const q = useDebouncedValue(search.trim());

  const {
    query,
    items,
    total,
  } = useAdminList<AuditRow>(
    "admin-audit",
    "/system/audit",
    {
      q,
      action: group,
    },
    25,
  );

  const securityCount = items.filter(isSecurityEntry).length;
  const actorCount = new Set(
    items
      .map((row) => row.actorEmail)
      .filter((email): email is string => Boolean(email)),
  ).size;

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-white/10 bg-black p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2 text-[#FF5A1F]">
              <Fingerprint className="size-4" aria-hidden="true" />
              <span className="text-[10px] font-black uppercase tracking-[0.2em]">
                Trust and accountability
              </span>
            </div>

            <h2 className="mt-3 text-2xl font-black tracking-tight text-white sm:text-3xl">
              Audit trail
            </h2>

            <p className="mt-2 text-sm leading-6 text-white/50">
              Investigate recorded platform activity. Review who
              performed an action, when it happened and which
              account or record it affected.
            </p>
          </div>

          <div className="rounded-xl border border-white/10 bg-white/4 px-4 py-3">
            <p className="text-[10px] font-bold uppercase tracking-widest text-white/40">
              Matching records
            </p>
            <p className="mt-1 text-lg font-black text-white">
              {query.isPending ? "Loading" : total}
            </p>
          </div>
        </div>
      </section>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <Metric
          label="Audit entries"
          value={total}
          detail="Records matching the current filters"
          icon={ScrollText}
        />

        <Metric
          label="Security-related entries"
          value={securityCount}
          detail="Security entries in loaded results"
          icon={ShieldAlert}
          warning={securityCount > 0}
        />

        <Metric
          label="Distinct actors"
          value={actorCount}
          detail="Identified actors in loaded results"
          icon={Activity}
        />
      </section>

      <Card className="border-white/10 bg-white/2.5 p-4 sm:p-5">
        <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_16rem] md:items-end">
          <div>
            <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.18em] text-white/40">
              Search audit history
            </p>
            <SearchInput
              label="Search audit history"
              value={search}
              onChange={setSearch}
              placeholder="Search action, actor, summary or ID"
            />
          </div>

          <div>
            <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.18em] text-white/40">
              Activity category
            </p>
            <SelectField
              label="Filter activity"
              value={group}
              onChange={(event) => setGroup(event.target.value)}
            >
              {GROUPS.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </SelectField>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/10 pt-4">
          <span className="text-[10px] font-bold uppercase tracking-widest text-white/35">
            Current view
          </span>

          <Badge tone="neutral">
            {group
              ? GROUPS.find((item) => item.value === group)?.label ??
                "Filtered"
              : "All activity"}
          </Badge>

          {q ? <Badge tone="gold">Search: {q}</Badge> : null}
        </div>
      </Card>

      {query.isPending ? (
        <PageSpinner />
      ) : query.isError ? (
        <div className="space-y-4">
          <Alert>{errorMessage(query.error)}</Alert>
          <Button
            variant="secondary"
            onClick={() => void query.refetch()}
          >
            Try again
          </Button>
        </div>
      ) : items.length === 0 ? (
        <Card className="border-white/10 bg-white/2 p-8">
          <EmptyState
            icon={
              <ScrollText
                className="size-6"
                aria-hidden="true"
              />
            }
            title="No matching audit entries"
            text={
              q || group
                ? "Try a different search term or activity category."
                : "No audit entries are currently available."
            }
          />
        </Card>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
            <div>
              <h3 className="text-sm font-bold text-white">
                Recorded activity
              </h3>
              <p className="mt-1 text-xs text-white/40">
                Newest first. The export contains the currently loaded
                entries.
              </p>
            </div>

            <ExportCsvButton
              fileName="audit-log.csv"
              headers={[
                "When",
                "Who",
                "Role",
                "IP",
                "Action",
                "Summary",
                "Target type",
                "Target",
              ]}
              rows={items.map((row) => [
                formatDateTime(row.createdAt),
                row.actorEmail ?? "System",
                row.actorRole ?? "",
                row.ip ?? "",
                row.action,
                row.summary,
                row.targetType ?? "",
                row.targetId ?? "",
              ])}
            />
          </div>

          <Card className="overflow-hidden border-white/10 bg-white/2">
            <div className="flex items-center gap-2 border-b border-white/10 px-5 py-3">
              <CalendarClock
                className="size-4 text-[#FF5A1F]"
                aria-hidden="true"
              />
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/45">
                Activity timeline
              </p>
            </div>

            <div className="divide-y divide-white/10">
              {items.map((row) => {
                const securityEntry = isSecurityEntry(row);

                return (
                  <article
                    key={row.id}
                    className="grid gap-4 px-5 py-5 transition-colors hover:bg-white/2.5 lg:grid-cols-[190px_minmax(0,1fr)]"
                  >
                    <div>
                      <p className="text-sm font-semibold text-white">
                        {formatDateTime(row.createdAt)}
                      </p>

                      <p className="mt-1 text-xs text-white/35">
                        {row.actorRole ?? "Unknown role"}
                      </p>

                      {row.ip ? (
                        <p className="mt-2 break-all font-mono text-[11px] text-white/35">
                          IP {row.ip}
                        </p>
                      ) : null}
                    </div>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        {securityEntry ? (
                          <ShieldAlert
                            className="size-4 text-[#FF5A1F]"
                            aria-label="Security-related activity"
                          />
                        ) : (
                          <ShieldCheck
                            className="size-4 text-white/35"
                            aria-hidden="true"
                          />
                        )}

                        <span className="text-sm font-bold text-white">
                          {row.actorEmail ?? "System"}
                        </span>

                        {securityEntry ? (
                          <Badge tone="brand">Security activity</Badge>
                        ) : null}

                        <Badge tone="neutral">{row.action}</Badge>
                      </div>

                      <p className="mt-3 text-sm leading-6 text-white/65">
                        {row.summary}
                      </p>

                      {row.targetType || row.targetId ? (
                        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-white/10 pt-3">
                          {row.targetType ? (
                            <span className="text-[10px] font-bold uppercase tracking-widest text-white/35">
                              {row.targetType}
                            </span>
                          ) : null}

                          {row.targetId ? (
                            <span className="break-all font-mono text-xs text-white/50">
                              {row.targetId}
                            </span>
                          ) : null}
                        </div>
                      ) : null}
                    </div>
                  </article>
                );
              })}
            </div>
          </Card>

          {query.hasNextPage ? (
            <div className="flex justify-center pt-2">
              <Button
                variant="secondary"
                loading={query.isFetchingNextPage}
                onClick={() => void query.fetchNextPage()}
              >
                Load more audit entries
              </Button>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}

/*
 * END OF FILE: frontend/src/pages/admin/AdminAudit.tsx
 */