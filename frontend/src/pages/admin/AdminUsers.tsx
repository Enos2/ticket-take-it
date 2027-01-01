/*
 * PROJECT: Ticket Take It
 * PATH: frontend/src/pages/admin/AdminUsers.tsx
 * STATUS: Administration account governance redesign
 * PURPOSE: Make platform account oversight clear, deliberate and auditable.
 * DETAILED EXPLANATION:
 * - Introduces an administration-focused account directory.
 * - Summarises active, disabled and administrator accounts in the loaded results.
 * - Makes role and account status immediately visible.
 * - Preserves search, CSV export, pagination and account status mutations.
 * - Prevents administrators from disabling their own account through this page.
 * - Preserves existing API contracts and confirmation safeguards.
 */

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ShieldCheck,
  UserCheck,
  UserRoundX,
  Users,
} from "lucide-react";

import ExportCsvButton from "../../components/ExportCsvButton";
import Alert from "../../components/ui/Alert";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import EmptyState from "../../components/ui/EmptyState";
import { PageSpinner } from "../../components/ui/Spinner";
import SearchInput from "../../components/ui/SearchInput";

import { ROLE_LABEL } from "../../lib/admin";
import type { AdminUser } from "../../lib/adminTypes";
import { api, errorMessage } from "../../lib/api";
import { useAuth } from "../../lib/authStore";
import { formatDate } from "../../lib/format";
import { useAdminList } from "../../lib/useAdminList";
import { useDebouncedValue } from "../../lib/useDebounce";
import { useTitle } from "../../lib/useTitle";

function Metric({
  label,
  value,
  detail,
  icon: Icon,
  accent = false,
}: {
  label: string;
  value: number;
  detail: string;
  icon: typeof Users;
  accent?: boolean;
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
              accent ? "text-[#FF5A1F]" : "text-white"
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

export default function AdminUsers() {
  useTitle("Users");

  const queryClient = useQueryClient();
  const me = useAuth((state) => state.user);

  const [search, setSearch] = useState("");
  const q = useDebouncedValue(search.trim());
  const [disabling, setDisabling] = useState<AdminUser | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const {
    query,
    items,
    total,
  } = useAdminList<AdminUser>(
    "admin-users",
    "/admin/users",
    { q },
  );

  const change = useMutation({
    mutationFn: ({
      user,
      isActive,
    }: {
      user: AdminUser;
      isActive: boolean;
    }) =>
      api.patch(`/admin/users/${user.id}/status`, {
        isActive,
      }),
    onSuccess: (_data, { user, isActive }) => {
      void queryClient.invalidateQueries({
        queryKey: ["admin-users"],
      });

      setDisabling(null);
      setError(null);

      setNotice(
        isActive
          ? `${user.fullName}'s account is enabled again.`
          : `${user.fullName}'s account is disabled and they were signed out everywhere.`,
      );
    },
    onError: (err) => {
      setDisabling(null);
      setNotice(null);
      setError(errorMessage(err));
    },
  });

  const activeCount = items.filter((user) => user.isActive).length;
  const disabledCount = items.filter((user) => !user.isActive).length;
  const adminCount = items.filter((user) => user.role === "ADMIN").length;

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-white/10 bg-black p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2 text-[#FF5A1F]">
              <ShieldCheck className="size-4" aria-hidden="true" />
              <span className="text-[10px] font-black uppercase tracking-[0.2em]">
                Platform governance
              </span>
            </div>

            <h2 className="mt-3 text-2xl font-black tracking-tight text-white sm:text-3xl">
              Account directory
            </h2>

            <p className="mt-2 text-sm leading-6 text-white/50">
              Review customer and administrator accounts, inspect
              access roles and manage account availability.
            </p>
          </div>

          <div className="rounded-xl border border-white/10 bg-white/4 px-4 py-3">
            <p className="text-[10px] font-bold uppercase tracking-widest text-white/40">
              Matching accounts
            </p>
            <p className="mt-1 text-lg font-black text-white">
              {query.isPending ? "Loading" : total}
            </p>
          </div>
        </div>
      </section>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <Metric
          label="Active accounts"
          value={activeCount}
          detail="Active accounts in loaded results"
          icon={UserCheck}
        />

        <Metric
          label="Disabled accounts"
          value={disabledCount}
          detail="Disabled accounts in loaded results"
          icon={UserRoundX}
          accent={disabledCount > 0}
        />

        <Metric
          label="Administrator accounts"
          value={adminCount}
          detail="Administrator accounts in loaded results"
          icon={ShieldCheck}
        />
      </section>

      <Card className="border-white/10 bg-white/2.5 p-4 sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="w-full lg:max-w-xl">
            <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.18em] text-white/40">
              Find an account
            </p>
            <SearchInput
              label="Search accounts"
              value={search}
              onChange={setSearch}
              placeholder="Search by name or email"
            />
          </div>

          <div className="flex items-center gap-2 text-xs text-white/40">
            <Users className="size-4 text-[#FF5A1F]" aria-hidden="true" />
            <span>
              {q
                ? "Showing matching accounts"
                : "Showing the account directory"}
            </span>
          </div>
        </div>
      </Card>

      {error || notice ? (
        <div className="space-y-3">
          {error ? <Alert>{error}</Alert> : null}
          {notice ? (
            <Alert variant="success">{notice}</Alert>
          ) : null}
        </div>
      ) : null}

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
              <Users className="size-6" aria-hidden="true" />
            }
            title="No accounts found"
            text={
              q
                ? "No account matches that search. Try another name or email."
                : "There are no accounts to display."
            }
          />
        </Card>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
            <div>
              <h3 className="text-sm font-bold text-white">
                Platform accounts
              </h3>
              <p className="mt-1 text-xs text-white/40">
                {total} {total === 1 ? "account" : "accounts"}
                {query.hasNextPage
                  ? ` · ${items.length} loaded. Export includes loaded accounts only.`
                  : ""}
              </p>
            </div>

            <ExportCsvButton
              fileName="users.csv"
              headers={[
                "Name",
                "Email",
                "Role",
                "Active",
                "Joined",
              ]}
              rows={items.map((user) => [
                user.fullName,
                user.email,
                ROLE_LABEL[user.role],
                user.isActive ? "Yes" : "No",
                formatDate(user.createdAt),
              ])}
            />
          </div>

          <ul className="space-y-3">
            {items.map((user) => {
              const isMe = user.id === me?.id;

              return (
                <li key={user.id}>
                  <Card className="border-white/10 bg-white/2.5 p-4 transition-colors hover:border-white/20 sm:p-5">
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                      <div className="flex min-w-0 items-start gap-4">
                        <div className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-black text-[#FF5A1F]">
                          {user.role === "ADMIN" ? (
                            <ShieldCheck
                              className="size-5"
                              aria-hidden="true"
                            />
                          ) : (
                            <Users
                              className="size-5"
                              aria-hidden="true"
                            />
                          )}
                        </div>

                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-bold text-white">
                              {user.fullName}
                            </h3>

                            <Badge
                              tone={
                                user.role === "ADMIN"
                                  ? "gold"
                                  : "neutral"
                              }
                            >
                              {ROLE_LABEL[user.role]}
                            </Badge>

                            {!user.isActive ? (
                              <Badge tone="brand">Disabled</Badge>
                            ) : (
                              <Badge tone="ok">Active</Badge>
                            )}

                            {isMe ? (
                              <Badge tone="neutral">Your account</Badge>
                            ) : null}
                          </div>

                          <p className="mt-1 break-all text-sm text-white/55">
                            {user.email}
                          </p>

                          <p className="mt-2 text-xs text-white/35">
                            Joined {formatDate(user.createdAt)}
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 flex-wrap items-center gap-2 lg:justify-end">
                        {isMe ? (
                          <span className="rounded-lg border border-white/10 px-3 py-2 text-xs font-semibold text-white/40">
                            Current administrator
                          </span>
                        ) : user.isActive ? (
                          <Button
                            size="sm"
                            variant="danger"
                            disabled={change.isPending}
                            onClick={() => {
                              setNotice(null);
                              setError(null);
                              setDisabling(user);
                            }}
                          >
                            Disable account
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            variant="secondary"
                            loading={
                              change.isPending &&
                              change.variables?.user.id === user.id
                            }
                            disabled={change.isPending}
                            onClick={() => {
                              setNotice(null);
                              setError(null);
                              change.mutate({
                                user,
                                isActive: true,
                              });
                            }}
                          >
                            Enable account
                          </Button>
                        )}
                      </div>
                    </div>
                  </Card>
                </li>
              );
            })}
          </ul>

          {query.hasNextPage ? (
            <div className="flex justify-center pt-3">
              <Button
                variant="secondary"
                loading={query.isFetchingNextPage}
                onClick={() => void query.fetchNextPage()}
              >
                Load more accounts
              </Button>
            </div>
          ) : null}
        </>
      )}

      <ConfirmDialog
        open={disabling !== null}
        title={`Disable ${disabling?.fullName ?? "this account"}?`}
        confirmLabel="Disable account"
        danger
        loading={change.isPending}
        onConfirm={() =>
          disabling &&
          change.mutate({
            user: disabling,
            isActive: false,
          })
        }
        onCancel={() => setDisabling(null)}
      >
        <div className="space-y-3">
          <p>
            This account will be signed out everywhere and cannot
            sign in again until an administrator enables it.
          </p>
          <p>
            Tickets the account already holds remain valid.
          </p>
          <p className="text-xs text-muted">
            You cannot disable your own administrator account from
            this page.
          </p>
        </div>
      </ConfirmDialog>
    </div>
  );
}

/*
 * END OF FILE: frontend/src/pages/admin/AdminUsers.tsx
 */