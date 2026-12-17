// ==========================================
// FILE: frontend/src/lib/useNow.ts
// PURPOSE: The current time as state, refreshed on an interval, so a screen can compare dates without calling Date.now() while it draws.
// ==========================================
import { useEffect, useState } from "react";

export function useNow(intervalMs = 60_000): number {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs]);

  return now;
}
// ==========================================
// END OF FILE: frontend/src/lib/useNow.ts
// ==========================================