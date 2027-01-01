
/*
 * PROJECT: Ticket Take It
 * PATH: frontend/src/components/EventReviews.tsx
 * STATUS: PURE-CONTRAST REDESIGN
 * PURPOSE: Displays event ratings, reviews and eligible attendee review forms.
 * DETAILED EXPLANATION:
 * Preserves paginated review loading, attendee eligibility, review creation,
 * editing, deletion, hidden-review notices and query invalidation.
 * Reworks the rating summary and review cards using black, white and orange.
 */

import { useState } from "react";
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { MessageSquareText, Star } from "lucide-react";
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
    <Card className="border-white/10 bg-[#0A0A0A] p-5 shadow-none sm:p-6">
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#FF5A1F]">
        Your experience
      </p>
      <h3 className="mt-2 text-xl font-bold text-white">
        {existing ? "Update your review" : "How was the event?"}
      </h3>
      <p className="mt-2 text-sm leading-6 text-white/55">
        You attended this event, so you can share your experience. Your first name and last initial are shown.
      </p>

      {existing?.hidden ? (
        <div className="mt-4">
          <Alert variant="info">An admin has hidden your review, so other people cannot see it.</Alert>
        </div>
      ) : null}

      {error ? (
        <div className="mt-4">
          <Alert>{error}</Alert>
        </div>
      ) : null}

      {saved && !error ? (
        <div className="mt-4">
          <Alert variant="success">Thank you. Your review has been saved.</Alert>
        </div>
      ) : null}

      <div className="mt-5 space-y-4">
        <div>
          <p className="mb-2 text-sm font-semibold text-white">Your rating</p>
          <StarInput value={rating} onChange={setRating} />
        </div>

        <TextAreaField
          label="Comment (optional)"
          rows={3}
          maxLength={1000}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          hint={`${comment.length} / 1000`}
        />

        <div className="flex flex-wrap gap-2">
          <Button loading={save.isPending} onClick={submit}>
            {existing ? "Update review" : "Post review"}
          </Button>

          {existing ? (
            <Button variant="ghost" loading={remove.isPending} onClick={() => remove.mutate()}>
              Delete review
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

  if (reviews.isPending || reviews.isError) return null;

  const summary = reviews.data.pages[0].summary;
  const items = reviews.data.pages.flatMap((page) => page.items);
  const canReview = mine.data?.canReview === true;

  if (summary.count === 0 && !canReview) return null;

  return (
    <section className="mt-16 border-t border-white/10 pt-10" aria-label="Reviews">
      <div className="mb-7 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#FF5A1F]">
            Attendee feedback
          </p>
          <h2 className="mt-2 text-2xl font-black tracking-tight text-white sm:text-3xl">
            Reviews
          </h2>
          <p className="mt-2 text-sm text-white/50">
            Experiences shared by people who attended.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs text-white/40">
          <MessageSquareText className="size-4 text-[#FF5A1F]" />
          Verified attendee reviews
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[18rem_minmax(0,1fr)]">
        <div className="space-y-5">
          {summary.count > 0 && summary.average !== null ? (
            <Card className="border-white/10 bg-[#0A0A0A] p-6 shadow-none">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-white/45">
                Overall rating
              </p>

              <div className="mt-3 flex items-end gap-2">
                <span className="text-5xl font-black leading-none tracking-tight text-white tabular-nums">
                  {summary.average.toFixed(1)}
                </span>
                <span className="pb-1 text-sm text-white/40">/ 5</span>
              </div>

              <Stars value={summary.average} className="mt-3" />

              <p className="mt-2 text-xs text-white/45">
                Based on {summary.count} {summary.count === 1 ? "review" : "reviews"}
              </p>

              <div className="mt-6 space-y-3" aria-label="Ratings breakdown">
                {([5, 4, 3, 2, 1] as const).map((number) => {
                  const count = summary.distribution[String(number) as "1" | "2" | "3" | "4" | "5"];
                  const percentage = summary.count > 0 ? (count / summary.count) * 100 : 0;

                  return (
                    <div key={number} className="flex items-center gap-3 text-xs">
                      <span className="w-3 font-semibold text-white/60">{number}</span>
                      <Star className="size-3 fill-[#FF5A1F] text-[#FF5A1F]" />
                      <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
                        <span
                          className="block h-full rounded-full bg-[#FF5A1F]"
                          style={{ width: `${percentage}%` }}
                        />
                      </span>
                      <span className="w-6 text-right tabular-nums text-white/40">{count}</span>
                    </div>
                  );
                })}
              </div>
            </Card>
          ) : null}

          {canReview && mine.data ? (
            <ReviewForm
              key={mine.data.review?.id ?? "new"}
              eventId={eventId}
              existing={mine.data.review}
            />
          ) : null}
        </div>

        <div className="min-w-0">
          {items.length === 0 ? (
            <Card className="border-dashed border-white/15 bg-transparent p-8 text-center shadow-none">
              <MessageSquareText className="mx-auto size-8 text-[#FF5A1F]" />
              <h3 className="mt-3 font-bold text-white">No reviews yet</h3>
              <p className="mt-2 text-sm text-white/45">
                Be the first to share how the event went.
              </p>
            </Card>
          ) : (
            <ul className="space-y-3">
              {items.map((review) => (
                <li key={review.id}>
                  <Card className="border-white/10 bg-[#0A0A0A] p-5 shadow-none sm:p-6">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <Stars value={review.rating} />
                        <p className="mt-2 font-semibold text-white">{review.author}</p>
                      </div>

                      <p className="text-xs text-white/40">
                        {formatDate(review.createdAt)}
                        {review.edited ? " · edited" : ""}
                      </p>
                    </div>

                    {review.comment ? (
                      <p className="mt-4 whitespace-pre-line text-sm leading-7 text-white/70">
                        {review.comment}
                      </p>
                    ) : null}
                  </Card>
                </li>
              ))}
            </ul>
          )}

          {reviews.hasNextPage ? (
            <div className="mt-5">
              <Button
                variant="secondary"
                loading={reviews.isFetchingNextPage}
                onClick={() => void reviews.fetchNextPage()}
              >
                Show more reviews
              </Button>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}

/* END OF FILE: frontend/src/components/EventReviews.tsx */
