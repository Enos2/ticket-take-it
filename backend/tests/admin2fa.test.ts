// ==========================================
// FILE: backend/tests/admin2fa.test.ts
// PURPOSE: Admins must turn on two-factor sign-in before they can use the admin area. They can still set it up, and nobody else is affected.
// ==========================================
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { env } from "../src/config/env";
import { prisma } from "../src/config/database";
import { api, authHeader, createSeller, createUser, resetDb } from "./helpers";

beforeEach(async () => {
  await resetDb();
  env.REQUIRE_ADMIN_2FA = true;
});

afterEach(() => {
  env.REQUIRE_ADMIN_2FA = false;
});

describe("admin two-factor requirement", () => {
  it("blocks the admin area for an admin without two-factor, with a code the frontend can act on", async () => {
    const admin = await createUser("ADMIN");
    const res = await api().get("/api/v1/admin/stats").set(authHeader(admin));
    expect(res.status).toBe(403);
    expect(res.body.code).toBe("TWO_FACTOR_REQUIRED");
  });

  it("still lets that admin load their profile and start two-factor setup", async () => {
    const admin = await createUser("ADMIN");

    const me = await api().get("/api/v1/users/me").set(authHeader(admin));
    expect(me.status).toBe(200);
    expect(me.body.data.twoFactorRequired).toBe(true);

    const setup = await api().post("/api/v1/auth/2fa/setup").set(authHeader(admin));
    expect(setup.status).toBe(200);
  });

  it("does not let a query string or a trailing slash get around it", async () => {
    const admin = await createUser("ADMIN");
    expect((await api().get("/api/v1/admin/stats/?x=/auth/").set(authHeader(admin))).status).toBe(403);
    expect((await api().get("/api/v1/admin/users?next=/users/me").set(authHeader(admin))).status).toBe(403);
  });

  it("opens the admin area once two-factor is on", async () => {
    const admin = await createUser("ADMIN");
    await prisma.user.update({ where: { id: admin.id }, data: { twoFactorEnabled: true, twoFactorSecret: "stored-secret" } });

    expect((await api().get("/api/v1/admin/stats").set(authHeader(admin))).status).toBe(200);
    const me = await api().get("/api/v1/users/me").set(authHeader(admin));
    expect(me.body.data.twoFactorRequired).toBe(false);
  });

  it("does not affect sellers or buyers", async () => {
    const seller = await createSeller();
    const buyer = await createUser("USER");
    expect((await api().get("/api/v1/users/me").set(authHeader(buyer))).body.data.twoFactorRequired).toBe(false);
    expect((await api().get("/api/v1/users/me").set(authHeader(seller.user))).status).toBe(200);
  });

  it("does nothing when the requirement is switched off", async () => {
    env.REQUIRE_ADMIN_2FA = false;
    const admin = await createUser("ADMIN");
    expect((await api().get("/api/v1/admin/stats").set(authHeader(admin))).status).toBe(200);
  });
});
// ==========================================
// END OF FILE: backend/tests/admin2fa.test.ts
// ==========================================