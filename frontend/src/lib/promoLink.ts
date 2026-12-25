// ==========================================
// FILE: frontend/src/lib/promoLink.ts
// PURPOSE: Remembers a promo code that arrived in a shared link (?promo=CODE), so it survives signing in.
// ==========================================

const KEY = "tti-shared-promo";

// Run once when the app starts, before any redirect can drop the address.
export function captureSharedPromo(): void {
  const code = new URLSearchParams(window.location.search).get("promo")?.trim().toUpperCase();
  if (!code || !/^[A-Z0-9_-]{3,32}$/.test(code)) return;
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ code, path: window.location.pathname }));
  } catch {
    // Storage is blocked. The buyer can still type the code.
  }
}

// The shared code for the page being viewed, if any.
export function sharedPromoFor(path: string): string | null {
  try {
    const saved = JSON.parse(sessionStorage.getItem(KEY) ?? "null") as { code: string; path: string } | null;
    return saved && saved.path === path ? saved.code : null;
  } catch {
    return null;
  }
}

export function forgetSharedPromo(): void {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // Nothing to forget.
  }
}

export function promoShareUrl(slug: string, code: string): string {
  return `${window.location.origin}/events/${encodeURIComponent(slug)}?promo=${encodeURIComponent(code)}`;
}
// ==========================================
// END OF FILE: frontend/src/lib/promoLink.ts
// ==========================================