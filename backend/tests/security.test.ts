// ==========================================
// FILE: backend/tests/security.test.ts
// PURPOSE: Account security: sign-in lockout, two-factor sign-in with recovery codes, and the list of signed-in devices.
// ==========================================
import { beforeEach, describe, expect, it } from "vitest";
import { prisma } from "../src/config/database";
import { signAccessToken, signChallengeToken, verifyChallengeToken } from "../src/utils/jwt";
import { decryptSecret, encryptSecret } from "../src/utils/secretBox";
import { base32Decode, currentStep, hotp, verifyTotp } from "../src/utils/totp";
import { LOCK_MINUTES, afterFailure, describeDevice, hashRecoveryCode, isLocked, newRecoveryCode, normaliseRecoveryCode } from "../src/modules/auth/security.rules";
import { api, resetDb } from "./helpers";

beforeEach(resetDb);

const creds = { email: "alice@test.dev", password: "Passw0rdTest", fullName: "Alice Tester" };
const PASSWORD = creds.password;

async function register() {
  const res = await api().post("/api/v1/auth/register").send(creds);
  expect(res.status).toBe(201);
  return res.body.data as { accessToken: string; refreshToken: string };
}

const login = (password: string, userAgent?: string) => {
  const req = api().post("/api/v1/auth/login");
  if (userAgent) req.set("User-Agent", userAgent);
  return req.send({ email: creds.email, password });
};

const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });

// The code the app would show right now, or for a step a little ahead.
const codeFor = (secret: string, stepsAhead = 0) => hotp(base32Decode(secret), currentStep() + stepsAhead);

// Registers, then turns two-factor on. Returns everything a test needs.
async function withTwoFactor() {
  const tokens = await register();
  const setup = await api().post("/api/v1/auth/2fa/setup").set(bearer(tokens.accessToken));
  expect(setup.status).toBe(200);
  const secret = setup.body.data.secret as string;

  const enabled = await api().post("/api/v1/auth/2fa/enable").set(bearer(tokens.accessToken)).send({ code: codeFor(secret) });
  expect(enabled.status).toBe(200);
  return { tokens, secret, recoveryCodes: enabled.body.data.recoveryCodes as string[] };
}

describe("security rules", () => {
  it("locks after five wrong attempts in a row, and forgets old ones", () => {
    const now = new Date("2026-12-18T10:00:00Z");
    let state = { failedLoginCount: 0, lastFailedLoginAt: null as Date | null };
    for (let i = 1; i <= 4; i++) {
      const next = afterFailure(state, now);
      expect(next.locked).toBe(false);
      state = next;
    }
    const fifth = afterFailure(state, now);
    expect(fifth.locked).toBe(true);
    expect(isLocked(fifth.lockedUntil, new Date(now.getTime() + 60_000))).toBe(true);
    expect(isLocked(fifth.lockedUntil, new Date(now.getTime() + (LOCK_MINUTES + 1) * 60_000))).toBe(false);

    const longAgo = new Date(now.getTime() - 60 * 60_000);
    expect(afterFailure({ failedLoginCount: 4, lastFailedLoginAt: longAgo }, now)).toMatchObject({ failedLoginCount: 1, locked: false });
  });

  it("makes recovery codes that are easy to type back in", () => {
    const code = newRecoveryCode();
    expect(code).toMatch(/^[a-z2-9]{5}-[a-z2-9]{5}$/);
    expect(hashRecoveryCode(code.toUpperCase())).toBe(hashRecoveryCode(code.replace("-", " ")));
    expect(normaliseRecoveryCode(" AbC-12 ")).toBe("abc12");
  });

  it("describes a device in plain words", () => {
    expect(describeDevice("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0 Safari/537.36")).toBe("Chrome on Windows");
    expect(describeDevice("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile Safari/604.1")).toBe("Safari on iOS");
    expect(describeDevice(null)).toBe("Unknown device");
  });

  it("encrypts a secret so it is not readable, and refuses a changed one", () => {
    const stored = encryptSecret("JBSWY3DPEHPK3PXP");
    expect(stored).not.toContain("JBSWY3DPEHPK3PXP");
    expect(decryptSecret(stored)).toBe("JBSWY3DPEHPK3PXP");
    expect(() => decryptSecret(stored.slice(0, -2) + "xx")).toThrow();
  });

  it("matches the published test codes, and accepts a code only once", () => {
    const rfc = Buffer.from("12345678901234567890");
    expect([0, 1, 2].map((c) => hotp(rfc, c))).toEqual(["755224", "287082", "359152"]);

    const secret = "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ";
    const now = new Date();
    const step = verifyTotp(secret, codeFor(secret), now);
    expect(step).toBe(currentStep(now));
    expect(verifyTotp(secret, codeFor(secret), now, step)).toBeNull();
    expect(verifyTotp(secret, "12345", now)).toBeNull();
  });

  it("does not accept a two-factor challenge as an access token, or the other way round", () => {
    const challenge = signChallengeToken("user-1");
    expect(verifyChallengeToken(challenge)).toBe("user-1");
    expect(verifyChallengeToken(signAccessToken({ sub: "user-1", email: "a@b.dev", role: "USER" }))).toBeNull();
    expect(verifyChallengeToken("garbage")).toBeNull();
  });
});

describe("sign-in lockout", () => {
  it("locks after five wrong passwords, even the right password is then refused, and it lifts by itself", async () => {
    await register();
    for (let i = 0; i < 5; i++) expect((await login("WrongPassw0rd")).status).toBe(401);

    const locked = await login(PASSWORD);
    expect(locked.status).toBe(401);
    expect(locked.body.message).toBe("Invalid credentials"); // the same answer as a wrong password

    await prisma.user.update({ where: { email: creds.email }, data: { lockedUntil: new Date(Date.now() - 1000) } });
    expect((await login(PASSWORD)).status).toBe(200);
    expect((await prisma.user.findUniqueOrThrow({ where: { email: creds.email } })).failedLoginCount).toBe(0);
  });

  it("does not lock someone who got the password wrong a few times and then right", async () => {
    await register();
    for (let i = 0; i < 3; i++) await login("WrongPassw0rd");
    expect((await login(PASSWORD)).status).toBe(200);
    expect((await prisma.user.findUniqueOrThrow({ where: { email: creds.email } })).failedLoginCount).toBe(0);
  });

  it("lifts the lock when the password is reset", async () => {
    await register();
    await prisma.user.update({ where: { email: creds.email }, data: { lockedUntil: new Date(Date.now() + 600_000), failedLoginCount: 3 } });
    const user = await prisma.user.findUniqueOrThrow({ where: { email: creds.email } });

    const { makeEmailToken } = await import("./helpers");
    const token = await makeEmailToken(user.id, "RESET_PASSWORD");
    expect((await api().post("/api/v1/auth/reset-password").send({ token, password: "NewPassw0rd1" })).status).toBe(200);
    expect((await api().post("/api/v1/auth/login").send({ email: creds.email, password: "NewPassw0rd1" })).status).toBe(200);
  });
});

describe("two-factor sign-in", () => {
  it("turns on after a code from the app is confirmed, and gives eight recovery codes", async () => {
    const { recoveryCodes, tokens } = await withTwoFactor();
    expect(recoveryCodes).toHaveLength(8);

    const status = await api().get("/api/v1/auth/2fa/status").set(bearer(tokens.accessToken));
    expect(status.body.data).toEqual({ enabled: true, recoveryCodesLeft: 8 });
  });

  it("does not turn on with a wrong code, and does not keep the secret readable in the database", async () => {
    const tokens = await register();
    const setup = await api().post("/api/v1/auth/2fa/setup").set(bearer(tokens.accessToken));
    const wrong = await api().post("/api/v1/auth/2fa/enable").set(bearer(tokens.accessToken)).send({ code: "000000" });
    expect(wrong.status).toBe(400);

    const stored = await prisma.user.findUniqueOrThrow({ where: { email: creds.email } });
    expect(stored.twoFactorEnabled).toBe(false);
    expect(stored.twoFactorSecret).not.toContain(setup.body.data.secret);
  });

  it("asks for a code after the password, and signs in with the right one", async () => {
    const { secret } = await withTwoFactor();

    const first = await login(PASSWORD);
    expect(first.status).toBe(200);
    expect(first.body.data.twoFactorRequired).toBe(true);
    expect(first.body.data.accessToken).toBeUndefined();
    const challengeToken = first.body.data.challengeToken as string;

    expect((await api().post("/api/v1/auth/login/2fa").send({ challengeToken, code: "000000" })).status).toBe(401);

    // The code used to turn it on cannot be used again, so the next step's code is used here.
    const ok = await api().post("/api/v1/auth/login/2fa").send({ challengeToken, code: codeFor(secret, 1) });
    expect(ok.status).toBe(200);
    expect(ok.body.data.accessToken).toBeTruthy();
    expect(ok.body.data.user.email).toBe(creds.email);
  });

  it("refuses a code that was already used", async () => {
    const { secret } = await withTwoFactor();
    const { challengeToken } = (await login(PASSWORD)).body.data;
    // Same step as the one used while turning it on.
    expect((await api().post("/api/v1/auth/login/2fa").send({ challengeToken, code: codeFor(secret) })).status).toBe(401);
  });

  it("lets a recovery code in once", async () => {
    const { recoveryCodes } = await withTwoFactor();

    const a = (await login(PASSWORD)).body.data.challengeToken;
    const first = await api().post("/api/v1/auth/login/2fa").send({ challengeToken: a, recoveryCode: recoveryCodes[0].toUpperCase() });
    expect(first.status).toBe(200);

    const b = (await login(PASSWORD)).body.data.challengeToken;
    expect((await api().post("/api/v1/auth/login/2fa").send({ challengeToken: b, recoveryCode: recoveryCodes[0] })).status).toBe(401);
  });

  it("counts wrong codes towards the lockout", async () => {
    await withTwoFactor();
    const { challengeToken } = (await login(PASSWORD)).body.data;
    for (let i = 0; i < 5; i++) await api().post("/api/v1/auth/login/2fa").send({ challengeToken, code: "000000" });
    expect((await prisma.user.findUniqueOrThrow({ where: { email: creds.email } })).lockedUntil).not.toBeNull();
  });

  it("does not let the challenge be used as a sign-in", async () => {
    await withTwoFactor();
    const { challengeToken } = (await login(PASSWORD)).body.data;
    expect((await api().get("/api/v1/auth/2fa/status").set(bearer(challengeToken))).status).toBe(401);
  });

  it("turns off only with the password and a code, and then signs in with just the password", async () => {
    const { tokens, secret } = await withTwoFactor();
    const auth = bearer(tokens.accessToken);

    expect((await api().post("/api/v1/auth/2fa/disable").set(auth).send({ password: "WrongPassw0rd", code: codeFor(secret, 1) })).status).toBe(400);
    expect((await api().post("/api/v1/auth/2fa/disable").set(auth).send({ password: PASSWORD, code: codeFor(secret, 1) })).status).toBe(200);

    const next = await login(PASSWORD);
    expect(next.body.data.accessToken).toBeTruthy();
    expect(await prisma.recoveryCode.count()).toBe(0);
  });

  it("makes new recovery codes and retires the old ones", async () => {
    const { tokens, secret, recoveryCodes } = await withTwoFactor();
    const res = await api()
      .post("/api/v1/auth/2fa/recovery-codes")
      .set(bearer(tokens.accessToken))
      .send({ password: PASSWORD, code: codeFor(secret, 1) });
    expect(res.status).toBe(200);
    expect(res.body.data.recoveryCodes).toHaveLength(8);

    const { challengeToken } = (await login(PASSWORD)).body.data;
    expect((await api().post("/api/v1/auth/login/2fa").send({ challengeToken, recoveryCode: recoveryCodes[0] })).status).toBe(401);
  });
});

describe("signed-in devices", () => {
  it("lists each device, marks this one, and signs one out", async () => {
    const first = await register();
    const second = (await login(PASSWORD, "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile Safari/604.1")).body.data;

    const list = await api().post("/api/v1/auth/sessions/list").set(bearer(first.accessToken)).send({ refreshToken: first.refreshToken });
    expect(list.status).toBe(200);
    expect(list.body.data).toHaveLength(2);
    expect(list.body.data.filter((s: { current: boolean }) => s.current)).toHaveLength(1);
    const phone = list.body.data.find((s: { device: string }) => s.device === "Safari on iOS");
    expect(phone).toBeTruthy();

    expect((await api().delete(`/api/v1/auth/sessions/${phone.id}`).set(bearer(first.accessToken))).status).toBe(200);
    expect((await api().post("/api/v1/auth/refresh").send({ refreshToken: second.refreshToken })).status).toBe(401);
  });

  it("signs out every other device and keeps this one", async () => {
    const first = await register();
    const second = (await login(PASSWORD)).body.data;
    await login(PASSWORD);

    const res = await api().post("/api/v1/auth/sessions/revoke-others").set(bearer(first.accessToken)).send({ refreshToken: first.refreshToken });
    expect(res.body.data.signedOut).toBe(2);
    expect((await api().post("/api/v1/auth/refresh").send({ refreshToken: second.refreshToken })).status).toBe(401);
    expect((await api().post("/api/v1/auth/refresh").send({ refreshToken: first.refreshToken })).status).toBe(200);
  });

  it("does not let one person sign out another's device", async () => {
    await register();
    const other = await api().post("/api/v1/auth/register").send({ email: "bob@test.dev", password: PASSWORD, fullName: "Bob Tester" });
    const target = await prisma.refreshToken.findFirstOrThrow({ where: { user: { email: creds.email } } });
    const res = await api().delete(`/api/v1/auth/sessions/${target.id}`).set(bearer(other.body.data.accessToken));
    expect(res.status).toBe(404);
  });
});
// ==========================================
// END OF FILE: backend/tests/security.test.ts
// ==========================================