// ==========================================
// FILE: frontend/src/components/ui/Card.tsx
// PURPOSE: Panel surface.
// ==========================================
import type { HTMLAttributes } from "react";
import { cx } from "../../lib/cx";

export default function Card({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cx("rounded-2xl border border-line bg-panel shadow-lg shadow-black/30", className)} {...rest} />;
}
// ==========================================
// END OF FILE: frontend/src/components/ui/Card.tsx
// ==========================================
