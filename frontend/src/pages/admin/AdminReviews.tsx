
/*
 * PROJECT: Ticket Take It
 * PATH: frontend/src/pages/admin/AdminReviews.tsx
 * STATUS: Administration review moderation redesign
 * PURPOSE: Provide administrators with a dedicated workspace for reviewing
 *          customer feedback and moderating inappropriate reviews.
 * DETAILED EXPLANATION:
 * - Preserves the existing /admin/reviews query and pagination behaviour.
 * - Preserves search, visibility and rating filters.
 * - Preserves the existing event review hide/restore API endpoint.
 * - Retains confirmation before hiding a review.
 * - Retains audit logging through the existing server endpoint.
 * - Uses the dedicated black, white and electric orange admin identity.
 */

import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  MessageSquareText,
  Eye,
  EyeOff,
  ShieldCheck,
} from "lucide-react";

import { Stars } from "../../components/StarRating";
import Alert from "../../components/ui/Alert";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import EmptyState from "../../components/ui/EmptyState";
import { SelectField } from "../../components/ui/Field";
import SearchInput from "../../components/ui/SearchInput";
import { PageSpinner } from "../../components/ui/Spinner";

import { api, errorMessage } from "../../lib/api";
import { formatDateTime } from "../../lib/format";
import type { AdminReview } from "../../lib/adminReviews";
import { useAdminList } from "../../lib/useAdminList";
import { useDebouncedValue } from "../../lib/useDebounce";
import { useTitle } from "../../lib/useTitle";

const KEY = "admin-reviews";

export default function AdminReviews() {
  useTitle("Reviews");

  const queryClient = useQueryClient();

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [maxRating, setMaxRating] = useState("");
  const [hiding, setHiding] = useState<AdminReview | null>(null);
  const [error, setError] = useState<string | null>(null);

  const q = useDebouncedValue(search.trim());

  const { query, items, total } = useAdminList<AdminReview>(
    KEY,
    "/admin/reviews",
    { q, status, maxRating },
    20,
  );

  const setHidden = useMutation({
    mutationFn: ({
      review,
      hidden,
    }: {
      review: AdminReview;
      hidden: boolean;
    }) =>
      api.patch(
        `/events/${review.event.id}/reviews/${review.id}`,
        { hidden },
      ),
    onSuccess: () => {
      setHiding(null);
      setError(null);
      void queryClient.invalidateQueries({ queryKey: [KEY] });
    },
    onError: (err) => {
      setHiding(null);
      setError(errorMessage(err));
    },
  });

  const hiddenCount = items.filter((review) => review.hidden).length;
  const visibleCount = items.length - hiddenCount;

  return (
    <div className="space-y-7">
      <section className="rounded-2xl border border-white/10 bg-black p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2 text-[#FF5A1F]">
              <ShieldCheck className="size-4" aria-hidden="true" />
              <span className="text-[10px] font-black uppercase tracking-[0.2em]">
                Trust and moderation
              </span>
            </div>

            <h2 className="mt-3 text-3xl font-black tracking-tight text-white sm:text-4xl">
              Review moderation
            </h2>

            <p className="mt-3 max-w-xl text-sm leading-6 text-white/50">
              Monitor customer feedback across the platform. Review
              event ratings, investigate inappropriate comments and
              control which reviews appear publicly.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:min-w-64">
            <div className="rounded-xl border border-white/10 bg-white/4 p-4">
              <p className="text-[10px] font-bold uppercase tracking-wider text-white/40">
                Matching reviews
              </p>
              <p className="mt-2 text-3xl font-black tabular-nums text-white">
                {total}
              </p>
            </div>

            <div className="rounded-xl border border-white/10 bg-white/4 p-4">
              <p className="text-[10px] font-bold uppercase tracking-wider text-white/40">
                On this page
              </p>
              <p className="mt-2 text-3xl font-black tabular-nums text-[#FF5A1F]">
                {items.length}
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="grid gap-3 sm:grid-cols-3">
        <Card className="border-white/10 bg-white/3 p-5">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-white/45">
            <MessageSquareText className="size-4 text-[#FF5A1F]" />
            Total matching
          </div>
          <p className="mt-3 text-3xl font-black tabular-nums text-white">
            {total}
          </p>
          <p className="mt-1 text-xs text-white/40">
            Reviews matching current filters
          </p>
        </Card>

        <Card className="border-white/10 bg-white/3 p-5">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-white/45">
            <Eye className="size-4 text-[#FF5A1F]" />
            Visible on page
          </div>
          <p className="mt-3 text-3xl font-black tabular-nums text-white">
            {visibleCount}
          </p>
          <p className="mt-1 text-xs text-white/40">
            Visible reviews on the current page
          </p>
        </Card>

        <Card className="border-white/10 bg-white/3 p-5">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-white/45">
            <EyeOff className="size-4 text-[#FF5A1F]" />
            Hidden on page
          </div>
          <p className="mt-3 text-3xl font-black tabular-nums text-white">
            {hiddenCount}
          </p>
          <p className="mt-1 text-xs text-white/40">
            Hidden reviews on the current page
          </p>
        </Card>
      </section>

      <section className="rounded-2xl border border-white/10 bg-white/2 p-5 sm:p-6">
        <div className="mb-5">
          <p className="text-[10px] font-black uppercase tracking-[0.18em] text-[#FF5A1F]">
            Review discovery
          </p>
          <h3 className="mt-1 text-lg font-black text-white">
            Find and filter reviews
          </h3>
        </div>

        <div className="grid gap-4 md:grid-cols-[1fr_12rem_12rem] md:items-end">
          <SearchInput
            label="Search reviews"
            value={search}
            onChange={setSearch}
            placeholder="Comment, event or reviewer"
          />

          <SelectField
            label="Visibility"
            value={status}
            onChange={(event) => setStatus(event.target.value)}
          >
            <option value="">All reviews</option>
            <option value="visible">Visible</option>
            <option value="hidden">Hidden</option>
          </SelectField>

          <SelectField
            label="Rating"
            value={maxRating}
            onChange={(event) => setMaxRating(event.target.value)}
          >
            <option value="">Any rating</option>
            <option value="2">2 stars or fewer</option>
            <option value="3">3 stars or fewer</option>
          </SelectField>
        </div>
      </section>

      {error ? (
        <Alert>{error}</Alert>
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
              <MessageSquareText
                className="size-6"
                aria-hidden="true"
              />
            }
            title="No reviews found"
            text={
              q || status || maxRating
                ? "No reviews match these filters. Try adjusting your search."
                : "Reviews written by customers who attended events will appear here."
            }
          />
        </Card>
      ) : (
        <section className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3 border-b border-white/10 pb-4">
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.18em] text-[#FF5A1F]">
                Moderation queue
              </p>
              <h3 className="mt-1 text-xl font-black text-white">
                Customer reviews
              </h3>
            </div>

            <p className="text-xs text-white/40">
              Newest reviews first
            </p>
          </div>

          <ul className="space-y-3">
            {items.map((review) => (
              <li key={review.id}>
                <Card className="border-white/10 bg-white/2.5 p-5 sm:p-6">
                  <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-3">
                        <Stars value={review.rating} />

                        {review.hidden ? (
                          <Badge tone="neutral">Hidden</Badge>
                        ) : (
                          <Badge tone="ok">Visible</Badge>
                        )}
                      </div>

                      <Link
                        to={`/events/${review.event.slug}`}
                        className="mt-3 inline-block text-lg font-black text-white transition-colors hover:text-[#FF5A1F]"
                      >
                        {review.event.title}
                      </Link>

                      <p className="mt-1 wrap-break-word text-xs text-white/40">
                        {review.user.fullName} · {review.user.email}
                      </p>

                      <p className="mt-1 text-xs text-white/35">
                        Submitted {formatDateTime(review.createdAt)}
                      </p>

                      <div className="mt-4 rounded-xl border border-white/10 bg-black/50 p-4">
                        {review.comment ? (
                          <p className="whitespace-pre-line text-sm leading-6 text-white/75">
                            {review.comment}
                          </p>
                        ) : (
                          <p className="text-sm italic text-white/35">
                            This customer submitted a rating without a comment.
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-wrap gap-2 lg:w-36 lg:flex-col">
                      {review.hidden ? (
                        <Button
                          size="sm"
                          variant="secondary"
                          loading={
                            setHidden.isPending &&
                            setHidden.variables?.review.id === review.id
                          }
                          disabled={setHidden.isPending}
                          onClick={() =>
                            setHidden.mutate({
                              review,
                              hidden: false,
                            })
                          }
                        >
                          <Eye className="size-4" />
                          Restore review
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant="danger"
                          disabled={setHidden.isPending}
                          onClick={() => setHiding(review)}
                        >
                          <EyeOff className="size-4" />
                          Hide review
                        </Button>
                      )}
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
                Load more reviews
              </Button>
            </div>
          ) : null}
        </section>
      )}

      <ConfirmDialog
        open={hiding !== null}
        title="Hide this review?"
        confirmLabel="Hide review"
        danger
        loading={setHidden.isPending}
        onConfirm={() =>
          hiding &&
          setHidden.mutate({
            review: hiding,
            hidden: true,
          })
        }
        onCancel={() => setHiding(null)}
      >
        <p>
          This review will stop appearing on the event page and will
          no longer count toward its average rating. The customer
          will be informed when they open the event. You can restore
          the review later. This action is recorded in the audit log.
        </p>

        {hiding?.comment ? (
          <p className="pt-3 whitespace-pre-line text-fg">
            &ldquo;{hiding.comment}&rdquo;
          </p>
        ) : null}
      </ConfirmDialog>
    </div>
  );
}

/*
 * END OF FILE: frontend/src/pages/admin/AdminReviews.tsx
 */
