// ==========================================
// FILE: backend/src/modules/auth/security.rules.ts
// PURPOSE: Pure rules for sign-in lockout, recovery codes, and how a device is described.
// ==========================================
import { createHash, randomBytes } from "crypto";

export const MAX_FAILED_ATTEMPTS = 5;
export const LOCK_MINUTES = 15;
const FAILURE_WINDOW_MS = LOCK_MINUTES * 60 * 1000; // failures older than this are forgotten

export const isLocked = (lockedUntil: Date | null, now: Date) => lockedUntil !== null && lockedUntil > now;

// What the counters become after one more wrong password or code.
export function afterFailure(current: { failedLoginCount: number; lastFailedLoginAt: Date | null }, now: Date) {
  const stale = current.lastFailedLoginAt === null || now.getTime() - current.lastFailedLoginAt.getTime() > FAILURE_WINDOW_MS;
  const count = (stale ? 0 : current.failedLoginCount) + 1;

  if (count >= MAX_FAILED_ATTEMPTS) {
    return { failedLoginCount: 0, lastFailedLoginAt: now, lockedUntil: new Date(now.getTime() + LOCK_MINUTES * 60 * 1000), locked: true };
  }
  return { failedLoginCount: count, lastFailedLoginAt: now, lockedUntil: null, locked: false };
}

// ---- recovery codes ----

// No letters that look like digits (i, l, o), so a code is easy to copy from paper.
const CODE_ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";
export const RECOVERY_CODE_COUNT = 8;

export function newRecoveryCode(): string {
  const bytes = randomBytes(10);
  let raw = "";
  for (const b of bytes) raw += CODE_ALPHABET[b % CODE_ALPHABET.length];
  return `${raw.slice(0, 5)}-${raw.slice(5)}`;
}

// Spaces, dashes and capitals do not matter when someone types a code back in.
export const normaliseRecoveryCode = (code: string) => code.toLowerCase().replace(/[^a-z0-9]/g, "");
export const hashRecoveryCode = (code: string) => createHash("sha256").update(normaliseRecoveryCode(code)).digest("hex");

// ---- devices ----

// "Chrome on Windows" from a browser's user agent text. Only the common cases, and "Unknown device" for the rest.
export function describeDevice(userAgent: string | null): string {
  if (!userAgent) return "Unknown device";
  const ua = userAgent;

  const browser = /Edg\//.test(ua) ? "Edge" : /OPR\/|Opera/.test(ua) ? "Opera" : /Firefox\//.test(ua) ? "Firefox" : /Chrome\//.test(ua) ? "Chrome" : /Safari\//.test(ua) ? "Safari" : null;
  const os = /Windows/.test(ua)
    ? "Windows"
    : /Android/.test(ua)
      ? "Android"
      : /iPhone|iPad|iPod/.test(ua)
        ? "iOS"
        : /Mac OS X|Macintosh/.test(ua)
          ? "macOS"
          : /Linux/.test(ua)
            ? "Linux"
            : null;

  if (browser && os) return `${browser} on ${os}`;
  return browser ?? os ?? "Unknown device";
}
// ==========================================
// END OF FILE: backend/src/modules/auth/security.rules.ts
// ==========================================