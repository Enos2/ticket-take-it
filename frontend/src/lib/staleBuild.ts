// ==========================================
// FILE: frontend/src/lib/staleBuild.ts
// PURPOSE: Reloads once when a page from an older deploy asks for a file that no longer exists.
// ==========================================
const KEY = "tti-reloaded-at";

export function reloadOnStaleBuild(): void {
  window.addEventListener("vite:preloadError", (event) => {
    if (!navigator.onLine) return; // offline is a different problem, and reloading won't help

    try {
      // At most once a minute, so a real fault can't cause an endless loop.
      const last = Number(sessionStorage.getItem(KEY) ?? 0);
      if (Date.now() - last < 60_000) return;
      sessionStorage.setItem(KEY, String(Date.now()));
    } catch {
      return; // without storage there is no way to guard against a loop
    }

    event.preventDefault();
    window.location.reload();
  });
}
// ==========================================
// END OF FILE: frontend/src/lib/staleBuild.ts
// ==========================================