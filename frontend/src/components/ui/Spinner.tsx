// ==========================================
// FILE: frontend/src/components/ui/Spinner.tsx
// PURPOSE: Loading indicators.
// ==========================================
import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { cx } from "../../lib/cx";

export function Spinner({ className }: { className?: string }) {
  return <Loader2 className={cx("size-5 animate-spin text-gold", className)} aria-label="Loading" />;
}

export function PageSpinner() {
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setSlow(true), 5000);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 px-4 text-center" role="status">
      <Spinner className="size-8" />
      {slow ? <p className="text-sm text-muted">This is taking longer than usual. The server may be waking up.</p> : null}
    </div>
  );
}
// ==========================================
// END OF FILE: frontend/src/components/ui/Spinner.tsx
// ==========================================