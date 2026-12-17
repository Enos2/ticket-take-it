// ==========================================
// FILE: backend/src/app.ts
// PURPOSE: Sets up Express with security headers and CORS.
// ==========================================
import express from "express";
import cors from "cors";
import helmet from "helmet";
import pinoHttp from "pino-http";
import { env } from "./config/env";
import { prisma } from "./config/database";
import { logger } from "./utils/logger";
import { generalLimiter } from "./middleware/rateLimit.middleware";
import { notFoundHandler, errorHandler } from "./middleware/error.middleware";
import routes from "./routes/index";

const app = express();

// Behind Render's proxy, trust one hop so req.ip is the real client IP.
// Rate limiting depends on this. If limits seem shared between users, check the hop count.
if (env.NODE_ENV === "production") app.set("trust proxy", 1);

app.use(helmet());

// CORS_ORIGIN may hold several origins, comma-separated.
const allowedOrigins = env.CORS_ORIGIN.split(",")
  .map((o) => o.trim())
  .filter(Boolean);
app.use(cors({ origin: allowedOrigins, credentials: true }));

// Health check sits before logging and rate limiting so uptime pings
// don't flood the logs or use up the request limit.
app.get("/health", (_req, res) => res.json({ success: true, status: "API is healthy" }));

// Readiness also checks the database. Point uptime monitoring at this one, and the host's restart check at /health,
// so a short database problem does not make the host restart a server that is otherwise fine.
app.get("/ready", async (_req, res) => {
  res.setHeader("Cache-Control", "no-store");
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ success: true, status: "ready" });
  } catch {
    res.status(503).json({ success: false, status: "database unavailable" });
  }
});

// The M-Pesa callback URL carries a secret. Never write it to the logs.
const hideCallbackSecret = (url = "") => url.replace(/(\/callbacks\/[^/]+\/)[^/?#]+/, "$1[redacted]");

app.use(
  pinoHttp({
    logger,
    serializers: {
      // No headers are logged at all, so tokens and signatures can't leak.
      req: (req: { id?: unknown; method?: string; url?: string }) => ({
        id: req.id,
        method: req.method,
        url: hideCallbackSecret(req.url),
      }),
      res: (res: { statusCode?: number }) => ({ statusCode: res.statusCode }),
    },
  })
);
app.use(generalLimiter);

// Paystack and Stripe sign the exact bytes they send, so their webhooks need the raw body.
// These MUST stay above express.json(), or the signature check will always fail.
app.use("/api/v1/payments/callbacks/paystack", express.raw({ type: "application/json", limit: "1mb" }));
app.use("/api/v1/payments/callbacks/stripe", express.raw({ type: "application/json", limit: "1mb" }));

app.use(express.json({ limit: "100kb" }));

app.use("/api/v1", routes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
// ==========================================
// END OF FILE: backend/src/app.ts
// ==========================================