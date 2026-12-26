// ==========================================
// FILE: frontend/src/components/ui/Badge.tsx
// PURPOSE: Small label.
// ==========================================
import type { ReactNode } from "react";
import { cx } from "../../lib/cx";

type Tone = "neutral" | "gold" | "brand" | "ok";

// Solid backgrounds, so a badge stays readable on top of a photo.
const tones: Record<Tone, string> = {
  neutral: "bg-panel-2 text-muted",
  gold: "bg-gold text-ink",
  brand: "bg-brand text-white",
  ok: "bg-ok text-ink",
};

export default function Badge({ tone = "neutral", children }: { tone?: Tone; children: ReactNode }) {
  return <span className={cx("inline-flex items-center rounded-full px-2.5 py-1 text-xs font-bold", tones[tone])}>{children}</span>;
}
// ==========================================
// END OF FILE: frontend/src/components/ui/Badge.tsx
// ==========================================
