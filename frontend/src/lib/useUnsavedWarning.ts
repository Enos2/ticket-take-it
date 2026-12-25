// ==========================================
// FILE: frontend/src/lib/useUnsavedWarning.ts
// PURPOSE: Asks the browser to warn before closing or reloading a page with unsaved changes.
// ==========================================
import { useEffect } from "react";

export function useUnsavedWarning(active: boolean): void {
  useEffect(() => {
    if (!active) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [active]);
}
// ==========================================
// END OF FILE: frontend/src/lib/useUnsavedWarning.ts
// ==========================================