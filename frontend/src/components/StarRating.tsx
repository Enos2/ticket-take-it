
/*
 * PROJECT: Ticket Take It
 * PATH: frontend/src/components/StarRating.tsx
 * STATUS: PURE-CONTRAST REDESIGN
 * PURPOSE: Displays ratings and allows attendees to select a rating.
 * DETAILED EXPLANATION:
 * Keeps the existing rating values, accessibility labels and callbacks.
 * Replaces the previous gold treatment with the approved electric-orange
 * accent while retaining clear unselected-star contrast.
 */

import { Star } from "lucide-react";
import { cx } from "../lib/cx";

export function Stars({ value, className }: { value: number; className?: string }) {
  const filled = Math.round(value);

  return (
    <span
      className={cx("inline-flex items-center gap-1", className)}
      role="img"
      aria-label={`${value} out of 5 stars`}
    >
      {[1, 2, 3, 4, 5].map((number) => (
        <Star
          key={number}
          className={cx(
            "size-4",
            number <= filled ? "fill-[#FF5A1F] text-[#FF5A1F]" : "text-white/20"
          )}
          aria-hidden="true"
        />
      ))}
    </span>
  );
}

export function StarInput({
  value,
  onChange,
  label = "Your rating",
}: {
  value: number;
  onChange: (value: number) => void;
  label?: string;
}) {
  return (
    <div role="group" aria-label={label} className="flex gap-1">
      {[1, 2, 3, 4, 5].map((number) => (
        <button
          key={number}
          type="button"
          aria-label={`${number} ${number === 1 ? "star" : "stars"}`}
          aria-pressed={number === value}
          onClick={() => onChange(number)}
          className="rounded-md p-1 transition-transform hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF5A1F]"
        >
          <Star
            className={cx(
              "size-7",
              number <= value ? "fill-[#FF5A1F] text-[#FF5A1F]" : "text-white/25"
            )}
            aria-hidden="true"
          />
        </button>
      ))}
    </div>
  );
}

/* END OF FILE: frontend/src/components/StarRating.tsx */
