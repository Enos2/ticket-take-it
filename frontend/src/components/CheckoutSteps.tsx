// ==========================================
// FILE: frontend/src/components/CheckoutSteps.tsx
// PURPOSE: Shows where the buyer is while paying.
// ==========================================
import { Check } from "lucide-react";
import { cx } from "../lib/cx";

const STEPS = ["Choose tickets", "Pay", "Get your tickets"];
const CURRENT = 1;

export default function CheckoutSteps() {
  return (
    <nav aria-label="Checkout progress" className="border-b border-line bg-panel/40">
      <ol className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-4 sm:px-6">
        {STEPS.map((label, i) => (
          <li key={label} className="flex flex-1 items-center gap-2 last:flex-none" aria-current={i === CURRENT ? "step" : undefined}>
            <span
              className={cx(
                "flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-bold",
                i < CURRENT ? "bg-gold text-ink" : i === CURRENT ? "bg-brand text-white" : "border border-line text-muted"
              )}
            >
              {i < CURRENT ? <Check className="size-4" aria-hidden="true" /> : i + 1}
            </span>
            <span className={cx("text-xs font-semibold sm:text-sm", i === CURRENT ? "text-fg" : "sr-only text-muted sm:not-sr-only")}>{label}</span>
            {i < STEPS.length - 1 ? <span className={cx("h-0.5 flex-1 rounded", i < CURRENT ? "bg-gold" : "bg-line")} aria-hidden="true" /> : null}
          </li>
        ))}
      </ol>
    </nav>
  );
}
// ==========================================
// END OF FILE: frontend/src/components/CheckoutSteps.tsx
// ==========================================