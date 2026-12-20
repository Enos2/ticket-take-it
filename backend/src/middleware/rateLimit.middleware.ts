// ==========================================
// FILE: backend/src/middleware/rateLimit.middleware.ts
// PURPOSE: Rate limiting protection, including per-person limits on actions that can be abused.
// ==========================================
import rateLimit from "express-rate-limit";
import { env } from "../config/env";

const base = {
  standardHeaders: true, // sends RateLimit-* headers so clients know when to retry
  legacyHeaders: false,
} as const;

// Provider callbacks come from a few IPs and are protected by a secret or signature, so they are never throttled.
const PROVIDER_CALLBACK = /^\/api\/v1\/payments\/callbacks\//;
// Door scanners and the live screen would share one venue IP, so they are limited per person instead.
const DOOR_PATH = /^\/api\/v1\/(checkin|door)(\/|$)/;

// Automated tests send hundreds of requests from one address.
const isTest = env.NODE_ENV === "test";

export const generalLimiter = rateLimit({
  ...base,
  windowMs: 15 * 60 * 1000,
  max: 300,
  skip: (req) => isTest || PROVIDER_CALLBACK.test(req.originalUrl) || DOOR_PATH.test(req.originalUrl),
  message: { success: false, message: "Too many requests, slow down." },
});

export const authLimiter = rateLimit({
  ...base,
  windowMs: 15 * 60 * 1000,
  max: 10,
  skip: () => isTest,
  message: { success: false, message: "Too many auth attempts, try again later." },
});

// Starting a payment can send a prompt to someone's phone, so it gets its own limit.
// Browsers report their own crashes here. Capped so it can't be used to fill the logs.
export const clientErrorLimiter = rateLimit({
  ...base,
  windowMs: 15 * 60 * 1000,
  max: 20,
  skip: () => isTest,
  message: { success: false, message: "Too many reports." },
});
// A busy entrance scans about one ticket a second, and the live screen refreshes every 5 seconds.
export const doorLimiter = rateLimit({
  ...base,
  windowMs: 15 * 60 * 1000,
  max: 1500,
  keyGenerator: (req) => req.user?.sub ?? "anonymous",
  skip: () => isTest,
  message: { success: false, message: "Too many scans, wait a moment." },
});
export const paymentLimiter = rateLimit({
  ...base,
  windowMs: 15 * 60 * 1000,
  max: 30,
  skip: () => isTest,
  message: { success: false, message: "Too many payment attempts, please wait a few minutes." },
});
// Sending a ticket emails a stranger, so it is limited per person to stop it being used to send spam.
export const transferLimiter = rateLimit({
  ...base,
  windowMs: 60 * 60 * 1000,
  max: 20,
  keyGenerator: (req) => req.user?.sub ?? "anonymous",
  skip: () => isTest,
  message: { success: false, message: "You are sending tickets too quickly. Please try again later." },
});

// ---- per-person limits ----
// These sit after authenticate, so each signed-in person has their own allowance and one shared address (a school, an office) cannot use it up for others.
// The automated tests skip them, except the ones that set ENABLE_RATE_LIMIT_TESTS to prove they work.
const limitsOff = () => isTest && process.env.ENABLE_RATE_LIMIT_TESTS !== "true";

const perPerson = (windowMs: number, max: number, message: string) =>
  rateLimit({
    ...base,
    windowMs,
    max,
    keyGenerator: (req) => req.user?.sub ?? "anonymous",
    skip: limitsOff,
    message: { success: false, message },
  });

// A promo code can be guessed by trying many. A real buyer checks a code once or twice.
export const promoCheckLimiter = perPerson(10 * 60 * 1000, 20, "Too many promo code attempts. Please wait a few minutes.");

// Every order holds tickets back from other buyers until it is paid or expires.
export const orderLimiter = perPerson(15 * 60 * 1000, 30, "You are placing orders too quickly. Please wait a few minutes.");

export const reviewWriteLimiter = perPerson(60 * 60 * 1000, 30, "Too many review changes. Please try again later.");
export const waitlistLimiter = perPerson(60 * 60 * 1000, 30, "Too many waitlist changes. Please try again later.");
export const galleryWriteLimiter = perPerson(60 * 60 * 1000, 100, "Too many gallery changes. Please try again later.");
// Includes test sends, which email only the organiser. The daily cap on real messages is enforced per event.
export const messageLimiter = perPerson(60 * 60 * 1000, 20, "Too many messages. Please try again later.");
// ==========================================
// END OF FILE: backend/src/middleware/rateLimit.middleware.ts
// ==========================================