// ==========================================
// FILE: frontend/src/components/OfflineBanner.tsx
// PURPOSE: Tells the visitor when their internet connection drops.
// ==========================================
import { useSyncExternalStore } from "react";

function subscribe(onChange: () => void) {
  window.addEventListener("online", onChange);
  window.addEventListener("offline", onChange);
  return () => {
    window.removeEventListener("online", onChange);
    window.removeEventListener("offline", onChange);
  };
}

export default function OfflineBanner() {
  const online = useSyncExternalStore(subscribe, () => navigator.onLine);
  if (online) return null;

  return (
    <p role="status" className="border-b border-gold/40 bg-gold/10 px-4 py-2 text-center text-sm text-fg">
      You are offline. Some information may be out of date until your connection returns.
    </p>
  );
}
// ==========================================
// END OF FILE: frontend/src/components/OfflineBanner.tsx
// ==========================================