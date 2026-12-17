// ==========================================
// FILE: backend/tests/health.test.ts
// PURPOSE: The public health checks: /health says the server is up, /ready also checks the database.
// ==========================================
import { describe, expect, it } from "vitest";
import { api } from "./helpers";

describe("health checks", () => {
  it("/health answers without signing in", async () => {
    const res = await api().get("/health");
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it("/ready answers when the database is reachable, and is never cached", async () => {
    const res = await api().get("/ready");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ success: true, status: "ready" });
    expect(res.headers["cache-control"]).toBe("no-store");
  });
});
// ==========================================
// END OF FILE: backend/tests/health.test.ts
// ==========================================