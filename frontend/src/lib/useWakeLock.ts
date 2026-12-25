// ==========================================
// FILE: frontend/src/lib/useWakeLock.ts
// PURPOSE: Keeps the screen on while something needs to stay visible.
// ==========================================
import { useEffect } from "react";

export function useWakeLock(active = true): void {
  useEffect(() => {
    if (!active || !("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let cancelled = false;

    async function request() {
      if (document.visibilityState !== "visible") return;
      try {
        const next = await navigator.wakeLock.request("screen");
        if (cancelled) await next.release();
        else lock = next;
      } catch {
        // Refused, for example on low battery. The screen simply dims as usual.
      }
    }

    // The browser drops the lock when the tab is hidden, so ask again on return.
    const onVisible = () => void request();
    void request();
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisible);
      void lock?.release();
    };
  }, [active]);
}
// ==========================================
// END OF FILE: frontend/src/lib/useWakeLock.ts
// ==========================================