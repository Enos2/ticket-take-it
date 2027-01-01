
/*
 * PROJECT: Ticket Take It
 * PATH: frontend/src/pages/admin/AdminSellers.tsx
 * STATUS: Administration seller-review centre redesign
 * PURPOSE: Give administrators a dedicated interface for seller oversight.
 * DETAILED EXPLANATION:
 * Preserves /admin/sellers, seller status mutations, application details,
 * confirmation dialogs, email notifications and existing permission boundaries.
 * Keeps approval, rejection, suspension and reinstatement actions intact.
 * Uses an administrative control-centre layout rather than the seller workspace
 * or ordinary customer account design.
 */

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Mail, Phone, ShieldCheck, Store, User } from "lucide-react";
import { AdminSellerDetails } from "../../components/SellerThread";
import Alert from "../../components/ui/Alert";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import Chips from "../../components/ui/Chips";
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import EmptyState from "../../components/ui/EmptyState";
import { PageSpinner } from "../../components/ui/Spinner";
import { api, errorMessage } from "../../lib/api";
import { sellerStatusTone } from "../../lib/admin";
import type { AdminSeller } from "../../lib/adminTypes";
import { formatDateTime } from "../../lib/format";
import { SELLER_STATUS_LABEL } from "../../lib/seller";
import { useAdminList } from "../../lib/useAdminList";
import { useTitle } from "../../lib/useTitle";
import type { SellerStatus } from "../../lib/types";

type Filter = "" | SellerStatus;
type Decision = "APPROVED" | "REJECTED" | "SUSPENDED";

const FILTERS: { label: string; value: Filter }[] = [
  { label: "Pending review", value: "PENDING" },
  { label: "Approved", value: "APPROVED" },
  { label: "Suspended", value: "SUSPENDED" },
  { label: "Rejected", value: "REJECTED" },
  { label: "All sellers", value: "" },
];

interface Action {
  label: string;
  decision: Decision;
  variant: "primary" | "secondary" | "danger";
  confirm: boolean;
}

function actionsFor(status: SellerStatus): Action[] {
  switch (status) {
    case "PENDING":
      return [
        { label: "Approve seller", decision: "APPROVED", variant: "primary", confirm: false },
        { label: "Reject application", decision: "REJECTED", variant: "danger", confirm: true },
      ];
    case "APPROVED":
      return [
        { label: "Suspend seller", decision: "SUSPENDED", variant: "danger", confirm: true },
      ];
    case "REJECTED":
      return [
        { label: "Approve instead", decision: "APPROVED", variant: "secondary", confirm: false },
      ];
    case "SUSPENDED":
      return [
        { label: "Reinstate seller", decision: "APPROVED", variant: "primary", confirm: false },
      ];
  }
}

function OverviewMetric({
  label,
  value,
  description,
}: {
  label: string;
  value: number;
  description: string;
}) {
  return (
    <Card className="border border-white/10 bg-black p-5">
      <p className="text-xs font-bold uppercase tracking-widest text-white/45">
        {label}
      </p>
      <p className="mt-3 text-3xl font-black text-white tabular-nums">{value}</p>
      <p className="mt-1 text-xs text-white/40">{description}</p>
    </Card>
  );
}

export default function AdminSellers() {
  useTitle("Seller administration");

  const queryClient = useQueryClient();

  const [filter, setFilter] = useState<Filter>("PENDING");
  const [pending, setPending] = useState<{
    seller: AdminSeller;
    decision: Decision;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const { query, items, total } = useAdminList<AdminSeller>(
    "admin-sellers",
    "/admin/sellers",
    { status: filter }
  );

  const change = useMutation({
    mutationFn: ({
      seller,
      decision,
    }: {
      seller: AdminSeller;
      decision: Decision;
    }) =>
      api.patch(`/admin/sellers/${seller.id}/status`, {
        status: decision,
      }),

    onSuccess: (_data, { seller, decision }) => {
      void queryClient.invalidateQueries({ queryKey: ["admin-sellers"] });
      void queryClient.invalidateQueries({ queryKey: ["admin-stats"] });

      setPending(null);
      setError(null);

      setNotice(
        decision === "APPROVED"
          ? `${seller.businessName} is approved and can now publish events. They were emailed.`
          : decision === "REJECTED"
            ? `${seller.businessName} was not approved. They were emailed.`
            : `${seller.businessName} is suspended. They were emailed.`
      );
    },

    onError: (err) => {
      setPending(null);
      setNotice(null);
      setError(errorMessage(err));
    },
  });

  function choose(seller: AdminSeller, action: Action) {
    setNotice(null);
    setError(null);

    if (action.confirm) {
      setPending({ seller, decision: action.decision });
    } else {
      change.mutate({ seller, decision: action.decision });
    }
  }

  return (
    <div className="space-y-8">
      <section className="border-b border-white/10 pb-7">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.22em] text-[#FF5A1F]">
              <ShieldCheck className="size-4" aria-hidden="true" />
              Platform administration
            </div>
            <h1 className="mt-3 text-3xl font-black tracking-tight text-white sm:text-4xl">
              Seller management
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-white/50">
              Review organiser applications and manage seller access to the platform.
            </p>
          </div>

          <div className="rounded-lg border border-white/10 bg-black px-4 py-3">
            <p className="text-[10px] font-bold uppercase tracking-widest text-white/40">
              Current view
            </p>
            <p className="mt-1 font-bold text-[#FF5A1F]">
              {filter === "PENDING" ? "Application review" : filter || "All sellers"}
            </p>
          </div>
        </div>
      </section>

      {error ? <Alert>{error}</Alert> : null}
      {notice ? <Alert variant="success">{notice}</Alert> : null}

      <section className="grid gap-4 sm:grid-cols-2">
        <OverviewMetric
          label="Records in current view"
          value={items.length}
          description={`${total} matching sellers`}
        />
        <OverviewMetric
          label="Review queue"
          value={filter === "PENDING" ? total : 0}
          description="Applications awaiting a decision"
        />
      </section>

      <section className="space-y-4">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#FF5A1F]">
            Seller oversight
          </p>
          <h2 className="mt-2 text-xl font-black text-white">Applications and accounts</h2>
          <p className="mt-1 text-sm text-white/45">
            Select a status to review the corresponding seller records.
          </p>
        </div>

        <Chips
          label="Filter sellers"
          options={FILTERS}
          value={filter}
          onChange={setFilter}
        />
      </section>

      {query.isPending ? (
        <PageSpinner />
      ) : query.isError ? (
        <div className="space-y-4">
          <Alert>{errorMessage(query.error)}</Alert>
          <Button variant="secondary" onClick={() => void query.refetch()}>
            Try again
          </Button>
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Store className="size-6" aria-hidden="true" />}
          title={filter === "PENDING" ? "No applications waiting" : "No sellers in this view"}
          text={
            filter === "PENDING"
              ? "New applications will appear here. Select All sellers to inspect the complete seller list."
              : "There are currently no seller records matching this filter."
          }
        />
      ) : (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-bold text-white">Seller records</h2>
            <span className="text-xs text-white/45">
              {total} {total === 1 ? "record" : "records"}
            </span>
          </div>

          <ul className="space-y-4">
            {items.map((seller) => (
              <li key={seller.id}>
                <Card className="overflow-hidden border border-white/10 bg-black p-0">
                  <div className="border-l-4 border-[#FF5A1F] p-5 sm:p-6">
                    <div className="flex flex-col gap-5 xl:flex-row xl:items-start xl:justify-between">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-3">
                          <div className="flex size-11 items-center justify-center rounded-lg border border-white/10 bg-white/4">
                            <Store className="size-5 text-[#FF5A1F]" aria-hidden="true" />
                          </div>
                          <div className="min-w-0">
                            <h3 className="text-lg font-black text-white">
                              {seller.businessName}
                            </h3>
                            <p className="mt-1 text-xs text-white/40">
                              Seller account
                            </p>
                          </div>
                          <Badge tone={sellerStatusTone(seller.status)}>
                            {SELLER_STATUS_LABEL[seller.status]}
                          </Badge>
                        </div>

                        <div className="mt-5 grid gap-3 md:grid-cols-2">
                          <div className="rounded-lg border border-white/10 bg-white/2.5 p-3">
                            <p className="text-[10px] font-bold uppercase tracking-widest text-white/40">
                              Account owner
                            </p>
                            <div className="mt-2 flex items-start gap-2">
                              <User className="mt-0.5 size-4 shrink-0 text-[#FF5A1F]" aria-hidden="true" />
                              <div className="min-w-0">
                                <p className="text-sm font-semibold text-white">
                                  {seller.user.fullName}
                                </p>
                                <p className="mt-1 break-all text-xs text-white/50">
                                  {seller.user.email}
                                </p>
                              </div>
                            </div>
                          </div>

                          <div className="rounded-lg border border-white/10 bg-white/2.5 p-3">
                            <p className="text-[10px] font-bold uppercase tracking-widest text-white/40">
                              Business contact
                            </p>
                            <div className="mt-2 space-y-2">
                              <p className="flex items-start gap-2 text-sm text-white/80">
                                <Mail className="mt-0.5 size-4 shrink-0 text-[#FF5A1F]" aria-hidden="true" />
                                <span className="break-all">{seller.businessEmail}</span>
                              </p>
                              {seller.businessPhone ? (
                                <p className="flex items-center gap-2 text-sm text-white/65">
                                  <Phone className="size-4 shrink-0 text-[#FF5A1F]" aria-hidden="true" />
                                  {seller.businessPhone}
                                </p>
                              ) : null}
                            </div>
                          </div>
                        </div>

                        <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-white/40">
                          <span>Applied {formatDateTime(seller.createdAt)}</span>
                          {seller.approvedAt ? (
                            <span>Approved {formatDateTime(seller.approvedAt)}</span>
                          ) : null}
                        </div>

                        <div className="mt-5 border-t border-white/10 pt-4">
                          <p className="mb-2 text-[10px] font-bold uppercase tracking-widest text-white/40">
                            Application details
                          </p>
                          <AdminSellerDetails sellerId={seller.id} />
                        </div>
                      </div>

                      <div className="flex shrink-0 flex-wrap gap-2 xl:max-w-52 xl:flex-col">
                        {actionsFor(seller.status).map((action) => (
                          <Button
                            key={action.label}
                            size="sm"
                            variant={action.variant}
                            loading={
                              change.isPending &&
                              change.variables?.seller.id === seller.id &&
                              change.variables.decision === action.decision
                            }
                            disabled={change.isPending}
                            onClick={() => choose(seller, action)}
                          >
                            {action.label}
                          </Button>
                        ))}
                      </div>
                    </div>
                  </div>
                </Card>
              </li>
            ))}
          </ul>

          {query.hasNextPage ? (
            <div className="flex justify-center pt-3">
              <Button
                variant="secondary"
                loading={query.isFetchingNextPage}
                onClick={() => void query.fetchNextPage()}
              >
                Load more sellers
              </Button>
            </div>
          ) : null}
        </section>
      )}

      <ConfirmDialog
        open={pending !== null}
        title={
          pending?.decision === "REJECTED"
            ? `Reject ${pending.seller.businessName}?`
            : `Suspend ${pending?.seller.businessName ?? "this seller"}?`
        }
        confirmLabel={
          pending?.decision === "REJECTED"
            ? "Reject application"
            : "Suspend seller"
        }
        danger
        loading={change.isPending}
        onConfirm={() => pending && change.mutate(pending)}
        onCancel={() => setPending(null)}
      >
        {pending?.decision === "REJECTED" ? (
          <p>
            The applicant is emailed that their application was not approved,
            and they cannot create events.
          </p>
        ) : (
          <>
            <p>
              New ticket sales for their events stop straight away, and they
              cannot manage events or scan tickets.
            </p>
            <p>
              Tickets people already bought stay valid. The seller is emailed.
              You can reinstate them later.
            </p>
          </>
        )}
      </ConfirmDialog>
    </div>
  );
}

/*
 * END OF FILE: frontend/src/pages/admin/AdminSellers.tsx
 */
