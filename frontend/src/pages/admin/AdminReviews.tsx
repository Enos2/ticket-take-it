// ==========================================
// FILE: frontend/src/pages/admin/AdminReviews.tsx
// PURPOSE: Every review on the site, with filters and search, so a bad one can be hidden or put back.
// ==========================================
import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { MessageSquareText } from "lucide-react";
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

  const { query, items, total } = useAdminList<AdminReview>(KEY, "/admin/reviews", { q, status, maxRating }, 20);

  const setHidden = useMutation({
    mutationFn: ({ review, hidden }: { review: AdminReview; hidden: boolean }) => api.patch(`/events/${review.event.id}/reviews/${review.id}`, { hidden }),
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

  return (
    <div>
      <div className="mb-6 grid gap-4 md:grid-cols-[1fr_12rem_12rem] md:items-end">
        <SearchInput label="Search" value={search} onChange={setSearch} placeholder="A word in the comment, an event, or who wrote it" />
        <SelectField label="Show" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All reviews</option>
          <option value="visible">Visible</option>
          <option value="hidden">Hidden</option>
        </SelectField>
        <SelectField label="Rating" value={maxRating} onChange={(e) => setMaxRating(e.target.value)}>
          <option value="">Any rating</option>
          <option value="2">2 stars or fewer</option>
          <option value="3">3 stars or fewer</option>
        </SelectField>
      </div>

      {error ? (
        <div className="mb-4">
          <Alert>{error}</Alert>
        </div>
      ) : null}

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
          icon={<MessageSquareText className="size-6" aria-hidden="true" />}
          title="No reviews found"
          text={q || status || maxRating ? "Try different filters." : "Reviews written by people who attended an event appear here."}
        />
      ) : (
        <>
          <p className="mb-3 text-sm text-muted">
            {total} {total === 1 ? "review" : "reviews"}, newest first. A hidden review is no longer shown or counted. The person who wrote it sees that it was hidden when they open the event.
          </p>

          <ul className="space-y-3">
            {items.map((r) => (
              <li key={r.id}>
                <Card className="p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-3">
                        <Stars value={r.rating} />
                        {r.hidden ? <Badge>Hidden</Badge> : null}
                      </p>
                      <p className="mt-2 text-sm text-fg">
                        <Link to={`/events/${r.event.slug}`} className="font-semibold hover:text-gold">
                          {r.event.title}
                        </Link>
                      </p>
                      <p className="text-xs text-muted">
                        {r.user.fullName} · {r.user.email} · {formatDateTime(r.createdAt)}
                      </p>
                    </div>

                    {r.hidden ? (
                      <Button size="sm" variant="secondary" loading={setHidden.isPending && setHidden.variables?.review.id === r.id} onClick={() => setHidden.mutate({ review: r, hidden: false })}>
                        Put back
                      </Button>
                    ) : (
                      <Button size="sm" variant="danger" onClick={() => setHiding(r)}>
                        Hide
                      </Button>
                    )}
                  </div>

                  {r.comment ? <p className="mt-3 text-sm whitespace-pre-line text-muted">{r.comment}</p> : <p className="mt-3 text-sm text-muted italic">A rating with no comment.</p>}
                </Card>
              </li>
            ))}
          </ul>

          {query.hasNextPage ? (
            <div className="mt-6 flex justify-center">
              <Button variant="secondary" loading={query.isFetchingNextPage} onClick={() => void query.fetchNextPage()}>
                Load more
              </Button>
            </div>
          ) : null}
        </>
      )}

      <ConfirmDialog
        open={hiding !== null}
        title="Hide this review?"
        confirmLabel="Hide review"
        danger
        loading={setHidden.isPending}
        onConfirm={() => hiding && setHidden.mutate({ review: hiding, hidden: true })}
        onCancel={() => setHiding(null)}
      >
        <p>It stops showing on the event page and no longer counts in the average rating. You can put it back at any time. The action is recorded in the audit log.</p>
        {hiding?.comment ? <p className="pt-2 whitespace-pre-line text-fg">&ldquo;{hiding.comment}&rdquo;</p> : null}
      </ConfirmDialog>
    </div>
  );
}
// ==========================================
// END OF FILE: frontend/src/pages/admin/AdminReviews.tsx
// ==========================================