// ==========================================
// FILE: frontend/src/main.tsx
// PURPOSE: App entry point.
// ==========================================
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { QueryClientProvider } from "@tanstack/react-query";
import "./index.css";
import App from "./App";
import AreaTheme from "./components/AreaTheme";
import ErrorBoundary from "./components/ErrorBoundary";
import { captureSharedPromo } from "./lib/promoLink";
import { installErrorReporting } from "./lib/reportError";
import { queryClient } from "./lib/queryClient";
import { reloadOnStaleBuild } from "./lib/staleBuild";

installErrorReporting();
captureSharedPromo();
reloadOnStaleBuild();

// Only in the built site, so it never gets in the way during development.
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => {
      // The site works the same without it.
    });
  });
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AreaTheme />
        <ErrorBoundary><App /></ErrorBoundary>
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>
);
// ==========================================
// END OF FILE: frontend/src/main.tsx
// ==========================================