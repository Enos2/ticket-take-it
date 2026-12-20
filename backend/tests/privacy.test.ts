// ==========================================
// FILE: backend/tests/privacy.test.ts
// PURPOSE: Downloading your own data: it holds your records, leaves out secrets and other people's details, and needs your password.
// ==========================================
import { beforeEach, describe, expect, it } from "vitest";
import { prisma } from "../src/config/database";
import { api, authHeader, createEventWithTicket, createSeller, createUser, placeOrder, resetDb } from "./helpers";

beforeEach(resetDb);

const creds = { email: "alice@test.dev", password: "Passw0rdTest", fullName: "Alice Tester" };

// A real account with a real password, so the password check can be tested.
async function registerAlice() {
  const res = await api().post("/api/v1/auth/register").send(creds);
  expect(res.status).toBe(201);
  const user = await prisma.user.findUniqueOrThrow({ where: { email: creds.email } });
  return { user: { id: user.id, email: user.email, role: user.role as "USER" }, accessToken: res.body.data.accessToken as string };
}

const exportData = (token: string, password: string) =>
  api().post("/api/v1/privacy/export").set({ Authorization: `Bearer ${token}` }).send({ password });

describe("downloading your own data", () => {
  it("returns the person's account, orders and tickets", async () => {
    const { accessToken, user } = await registerAlice();
    const seller = await createSeller();
    const { event, ticket } = await createEventWithTicket({ sellerProfileId: seller.profile.id, quantity: 10, priceCents: 0 });
    const order = await placeOrder(user, [{ ticketTypeId: ticket.id, quantity: 2 }]);
    expect(order.status).toBe(201);
    await prisma.favorite.create({ data: { userId: user.id, eventId: event.id } });

    const res = await exportData(accessToken, creds.password);
    expect(res.status).toBe(200);
    expect(res.headers["cache-control"]).toContain("no-store");

    const data = res.body.data;
    expect(data.account).toMatchObject({ email: creds.email, fullName: creds.fullName, role: "USER" });
    expect(data.orders).toHaveLength(1);
    expect(data.orders[0].reference).toBe(order.body.data.reference);
    expect(data.orders[0].items[0]).toMatchObject({ quantity: 2 });
    expect(data.tickets).toHaveLength(2);
    expect(data.favourites).toHaveLength(1);
    expect(data.notes.length).toBeGreaterThan(0);
  });

  it("leaves out secrets: password, sign-in tokens, two-factor secret and the QR code of a ticket", async () => {
    const { accessToken, user } = await registerAlice();
    const seller = await createSeller();
    const { ticket } = await createEventWithTicket({ sellerProfileId: seller.profile.id, quantity: 10, priceCents: 0 });
    await placeOrder(user, [{ ticketTypeId: ticket.id, quantity: 1 }]);
    await prisma.user.update({ where: { id: user.id }, data: { twoFactorEnabled: true, twoFactorSecret: "very-secret-value" } });

    const res = await exportData(accessToken, creds.password);
    const text = JSON.stringify(res.body);
    const stored = await prisma.ticket.findFirstOrThrow({ where: { userId: user.id } });
    const hash = (await prisma.user.findUniqueOrThrow({ where: { id: user.id } })).passwordHash;

    expect(text).not.toContain(hash);
    expect(text).not.toContain("very-secret-value");
    expect(text).not.toContain(stored.code);
    expect(text).not.toContain("passwordHash");
    expect(text).not.toContain("twoFactorSecret");
    expect(res.body.data.account.twoFactorEnabled).toBe(true); // only the fact that it is on
  });

  it("does not include other people's data", async () => {
    const { accessToken } = await registerAlice();
    const seller = await createSeller();
    const { ticket } = await createEventWithTicket({ sellerProfileId: seller.profile.id, quantity: 10, priceCents: 0 });
    const stranger = await createUser("USER");
    await placeOrder(stranger, [{ ticketTypeId: ticket.id, quantity: 1 }]);

    const res = await exportData(accessToken, creds.password);
    expect(res.body.data.orders).toHaveLength(0);
    expect(res.body.data.tickets).toHaveLength(0);
    expect(JSON.stringify(res.body)).not.toContain(stranger.email);
  });

  it("shows an organiser their events and business details", async () => {
    const { accessToken, user } = await registerAlice();
    const profile = await prisma.sellerProfile.create({
      data: { userId: user.id, businessName: "Alice Events", businessEmail: "biz@alice.dev", status: "APPROVED", approvedAt: new Date() },
    });
    await createEventWithTicket({ sellerProfileId: profile.id, quantity: 5, priceCents: 0 });

    const res = await exportData(accessToken, creds.password);
    expect(res.body.data.organiser).toMatchObject({ businessName: "Alice Events", businessEmail: "biz@alice.dev" });
    expect(res.body.data.organiser.events).toHaveLength(1);
  });

  it("needs the right password", async () => {
    const { accessToken } = await registerAlice();
    const wrong = await exportData(accessToken, "WrongPassw0rd");
    expect(wrong.status).toBe(400);
    expect(wrong.body.data).toBeUndefined();
  });

  it("needs a signed-in person", async () => {
    const res = await api().post("/api/v1/privacy/export").send({ password: creds.password });
    expect(res.status).toBe(401);
  });

  it("is recorded in the audit log", async () => {
    const { accessToken, user } = await registerAlice();
    await exportData(accessToken, creds.password);
    const entry = await prisma.auditLog.findFirst({ where: { action: "privacy.export", actorId: user.id } });
    expect(entry).not.toBeNull();
  });
});
// ==========================================
// END OF FILE: backend/tests/privacy.test.ts
// ==========================================