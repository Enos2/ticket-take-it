
/*
 * PROJECT: Ticket Take It
 * PATH: frontend/src/components/ui/styles.ts
 * STATUS: PURE CONTRAST BUTTON SYSTEM
 * PURPOSE: Standardise buttons and button-like links across the platform.
 * DETAILED EXPLANATION:
 * - Primary actions use electric orange with black text.
 * - Secondary actions use black with white borders and text.
 * - Ghost actions remain clean and minimal.
 * - Removes orange glow shadows and blended hover effects.
 * - Preserves existing variants, sizes and public function signature.
 */

import { cx } from "../../lib/cx";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
export type ButtonSize = "sm" | "md" | "lg";

const base =
  "inline-flex items-center justify-center gap-2 rounded-full font-semibold whitespace-nowrap transition-colors duration-200 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50";

const variants: Record<ButtonVariant, string> = {
  primary:
    "border border-brand bg-brand text-black hover:border-brand-hover hover:bg-brand-hover",
  secondary:
    "border border-white bg-black text-white hover:border-brand hover:text-brand",
  ghost:
    "border border-transparent bg-transparent text-white hover:border-white/30 hover:text-brand",
  danger:
    "border border-brand bg-black text-brand hover:bg-brand hover:text-black",
};

const sizes: Record<ButtonSize, string> = {
  sm: "h-9 px-3 text-sm",
  md: "h-11 px-5 text-sm",
  lg: "h-12 px-7 text-base",
};

export function buttonClasses(
  variant: ButtonVariant = "primary",
  size: ButtonSize = "md",
): string {
  return cx(base, variants[variant], sizes[size]);
}

/*
 * END OF FILE: frontend/src/components/ui/styles.ts
 */
