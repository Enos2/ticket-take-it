// ==========================================
// FILE: frontend/src/components/InstallAppButton.tsx
// PURPOSE: Offers to install the site as an app, only when the browser says it can.
// ==========================================
import { useEffect, useState } from "react";

interface InstallPromptEvent extends Event {
  prompt: () => Promise<unknown>;
}

export default function InstallAppButton() {
  const [offer, setOffer] = useState<InstallPromptEvent | null>(null);

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault(); // we show our own button instead
      setOffer(e as InstallPromptEvent);
    };
    const onInstalled = () => setOffer(null);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (!offer) return null;

  return (
    <button
      type="button"
      onClick={() => {
        void offer.prompt();
        setOffer(null); // the browser lets each offer be used once
      }}
      className="rounded-lg border border-gold px-3 py-1.5 text-sm font-semibold text-gold"
    >
      Install app
    </button>
  );
}
// ==========================================
// END OF FILE: frontend/src/components/InstallAppButton.tsx
// ==========================================