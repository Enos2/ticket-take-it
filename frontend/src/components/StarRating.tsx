// ==========================================
// FILE: frontend/src/components/StarRating.tsx
// PURPOSE: Stars to show a rating, and stars to pick one.
// ==========================================
import { Star } from "lucide-react";
import { cx } from "../lib/cx";

// Shows a rating from 0 to 5. Part of a star is not drawn: the rating is rounded to the nearest star.
export function Stars({ value, className }: { value: number; className?: string }) {
  const filled = Math.round(value);
  return (
    <span className={cx("inline-flex gap-0.5", className)} role="img" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} className={cx("size-4", n <= filled ? "fill-gold text-gold" : "text-line")} aria-hidden="true" />
      ))}
    </span>
  );
}

// Lets someone pick 1 to 5 stars.
export function StarInput({ value, onChange, label = "Your rating" }: { value: number; onChange: (value: number) => void; label?: string }) {
  return (
    <div role="group" aria-label={label} className="flex gap-1">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          aria-label={`${n} ${n === 1 ? "star" : "stars"}`}
          aria-pressed={n === value}
          onClick={() => onChange(n)}
          className="rounded-md p-1 transition-transform hover:scale-110 focus-visible:outline-2 focus-visible:outline-gold"
        >
          <Star className={cx("size-7", n <= value ? "fill-gold text-gold" : "text-line")} aria-hidden="true" />
        </button>
      ))}
    </div>
  );
}
// ==========================================
// END OF FILE: frontend/src/components/StarRating.tsx
// ==========================================