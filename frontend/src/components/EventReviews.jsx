// ==========================================
// FILE: frontend/src/components/EventReviews.tsx
// PURPOSE: The reviews of an event: rating summary, the list, and a form for people who were checked in to write their own.
// ==========================================
import { useState } from "react";
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, errorMessage } from "../lib/api";
import { useAuth } from "../lib/authStore";
import { formatDate } from "../lib/format";
import type { MyReview, ReviewPage, SaveReviewPayload } from "../lib/reviews";
import { StarInput, Stars } from "./StarRating";
import Alert from "./ui/Alert";
import Button from "./ui/Button";
import Card from "./ui/Card";
import { TextAreaField } from "./ui/Field";

const PAGE_SIZE = 10;

function ReviewForm({ eventId, existing }: { eventId: string; existing: MyReview["review"] }) {
  const queryClient = useQueryClient();
  const [rating, setRating] = useState(existing?.rating ?? 0);
  const [comment, setComment] = useState(existing?.comment ?? "");
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  function refresh() {
    void queryClient.invalidateQueries({ queryKey: ["reviews", eventId] });
    void queryClient.invalidateQueries({ queryKey: ["my-review", eventId] });
  }

  const save = useMutation({
    mutationFn: (body: SaveReviewPayload) => api.put(`/events/${eventId}/reviews`, body),
    onSuccess: () => {
      setError(null);
      setSaved(true);
      refresh();
    },
    onError: (err) => setError(errorMessage(err)),
  });

  const remove = useMutation({
    mutationFn: () => api.delete(`/events/${eventId}/reviews`),
    onSuccess: () => {
      setRating(0);
      setComment("");
      setSaved(false);
      setError(null);
      refresh();
    },
    onError: (err) => setError(errorMessage(err)),
  });

  function submit() {
    if (rating < 1) {
      setError("Pick a rating from 1 to 5 stars");
      return;
    }
    setError(null);
    setSaved(false);
    save.mutate({ rating, comment: comment.trim() || undefined });
  }

  return (
    <Card className="p-6">
      <h3 className="text-lg font-bold text-fg">{existing ? "Your review" : "How was it?"}</h3>
      <p className="mt-1 text-sm text-muted">You were at this event, so you can rate it. Your first name and last initial are shown.</p>

      {existing?.hidden ? <div className="mt-4"><Alert variant="info">An admin has hidden your review, so other people cannot see it.</Alert></div> : null}
      {error ? <div className="mt-4"><Alert>{error}</Alert></div> : null}
      {saved && !error ? <div className="mt-4"><Alert variant="success">Thank you, your review is saved.</Alert></div> : null}

      <div className="mt-4 space-y-4">
        <StarInput value={rating} onChange={setRating} />
        <TextAreaField
          label="Comment (optional)"
          rows={3}
          maxLength={1000}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          hint={`${comment.length} / 1000`}
        />
        <div className="flex gap-2">
          <Button loading={save.isPending} onClick={submit}>
            {existing ? "Update review" : "Post review"}
          </Button>
          {existing ? (
            <Button variant="ghost" loading={remove.isPending} onClick={() => remove.mutate()}>
              Delete
            </Button>
          ) : null}
        </div>
      </div>
    </Card>
  );
}

export default function EventReviews({ eventId }: { eventId: string }) {
  const user = useAuth((s) => s.user);

  const reviews = useInfiniteQuery({
    queryKey: ["reviews", eventId],
    queryFn: ({ pageParam }) => api.get<ReviewPage>(`/events/${eventId}/reviews?page=${pageParam}&limit=${PAGE_SIZE}`),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.page * last.limit < last.total ? last.page + 1 : undefined),
  });

  const mine = useQuery({
    queryKey: ["my-review", eventId],
    queryFn: () => api.get<MyReview>(`/events/${eventId}/reviews/mine`),
    enabled: Boolean(user),
  });

  if (reviews.isPending || reviews.isError) return null; // reviews are a bonus: a problem here never breaks the event page

  const summary = reviews.data.pages[0].summary;
  const items = reviews.data.pages.flatMap((p) => p.items);
  const canReview = mine.data?.canReview === true;

  // Before the event there is nothing to show, so the section stays out of the way.
  if (summary.count === 0 && !canReview) return null;

  return (
    <section className="mt-16" aria-label="Reviews">
      <h2 className="mb-6 text-2xl font-bold text-fg">Reviews</h2>

      <div className="grid gap-8 lg:grid-cols-[18rem_1fr]">
        <div className="space-y-6">
          {summary.count > 0 && summary.average !== null ? (
            <Card className="p-6">
              <p className="text-4xl font-extrabold text-fg tabular-nums">{summary.average.toFixed(1)}</p>
              <Stars value={summary.average} className="mt-2" />
              <p className="mt-1 text-sm text-muted">
                {summary.count} {summary.count === 1 ? "review" : "reviews"}
              </p>
              <ul className="mt-4 space-y-1.5" aria-label="Ratings breakdown">
                {([5, 4, 3, 2, 1] as const).map((n) => {
                  const count = summary.distribution[String(n) as "1" | "2" | "3" | "4" | "5"];
                  return (
                    <li key={n} className="flex items-center gap-2 text-xs text-muted">
                      <span className="w-3 tabular-nums">{n}</span>
                      <span className="h-2 flex-1 overflow-hidden rounded-full bg-line">
                        <span className="block h-full rounded-full bg-gold" style={{ width: `${(count / summary.count) * 100}%` }} />
                      </span>
                      <span className="w-6 text-right tabular-nums">{count}</span>
                    </li>
                  );
                })}
              </ul>
            </Card>
          ) : null}

          {canReview && mine.data ? <ReviewForm key={mine.data.review?.id ?? "new"} eventId={eventId} existing={mine.data.review} /> : null}
        </div>

        <div>
          {items.length === 0 ? (
            <p className="text-sm text-muted">No reviews yet. Be the first to share how it went.</p>
          ) : (
            <ul className="space-y-4">
              {items.map((r) => (
                <li key={r.id}>
                  <Card className="p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="flex items-center gap-3">
                        <Stars value={r.rating} />
                        <span className="text-sm font-semibold text-fg">{r.author}</span>
                      </p>
                      <p className="text-xs text-muted">
                        {formatDate(r.createdAt)}
                        {r.edited ? " · edited" : ""}
                      </p>
                    </div>
                    {r.comment ? <p className="mt-3 text-sm whitespace-pre-line text-fg">{r.comment}</p> : null}
                  </Card>
                </li>
              ))}
            </ul>
          )}

          {reviews.hasNextPage ? (
            <div className="mt-5">
              <Button variant="secondary" loading={reviews.isFetchingNextPage} onClick={() => void reviews.fetchNextPage()}>
                Show more reviews
              </Button>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
// ==========================================
// END OF FILE: frontend/src/components/EventReviews.tsx
// ==========================================