// ==========================================
// FILE: backend/tests/promos.test.ts
// PURPOSE: Promo codes: seller management, discounts (percent, fixed, KES rounding), limits, releasing a use, and ledger accuracy.
// ==========================================
import { beforeEach, describe, expect, it } from "vitest";
import { prisma } from "../src/config/database";
import { cancelOrder } from "../src/modules/orders/orders.service";
import { postSaleEntries } from "../src/modules/finance/ledger.service";
import { allocateDiscount, discountFor } from "../src/modules/promos/promo.rules";
import { api, authHeader, createEventWithTicket, createSeller, createUser, inDays, payOrder, resetDb } from "./helpers";

beforeEach(resetDb);

async function setup(opts: { priceCents?: number; currency?: string; quantity?: number } = {}) {
  const seller = await createSeller();
  const { event, ticket } = await createEventWithTicket({
    sellerProfileId: seller.profile.id,
    quantity: opts.quantity ?? 20,
    priceCents: opts.priceCents ?? 10_000,
    currency: opts.currency ?? "USD",
  });
  return { seller, event, ticket };
}

const makePromo = (
  seller: { user: { id: string; email: string; role: "USER" | "SELLER" | "ADMIN" } },
  eventId: string,
  body: Record<string, unknown>
) => api().post(`/api/v1/events/${eventId}/promos`).set(authHeader(seller.user)).send(body);

const orderWith = (
  buyer: { id: string; email: string; role: "USER" | "SELLER" | "ADMIN" },
  ticketTypeId: string,
  quantity: number,
  promoCode?: string
) => api().post("/api/v1/orders").set(authHeader(buyer)).send({ items: [{ ticketTypeId, quantity }], promoCode });

describe("promo maths", () => {
  it("rounds a percentage down to whole shillings for KES", () => {
    expect(discountFor({ percentOff: 10, amountOffCents: null }, 12_300, "KES")).toBe(1_200);
    expect(discountFor({ percentOff: 10, amountOffCents: null }, 12_300, "USD")).toBe(1_230);
  });

  it("never takes off more than the total", () => {
    expect(discountFor({ percentOff: null, amountOffCents: 99_999 }, 5_000, "USD")).toBe(5_000);
  });

  it("shares a discount across lines so the shares add up exactly and none goes below zero", () => {
    const shares = allocateDiscount([10_000, 3_300, 700], 4_100, "KES");
    expect(shares.reduce((a, b) => a + b, 0)).toBe(4_100);
    shares.forEach((s, i) => {
      expect(s % 100).toBe(0);
      expect(s).toBeGreaterThanOrEqual(0);
      expect(s).toBeLessThanOrEqual([10_000, 3_300, 700][i]);
    });
  });
});

describe("managing promo codes", () => {
  it("lets the owner create, list, switch off and delete a code", async () => {
    const { seller, event } = await setup();
    const created = await makePromo(seller, event.id, { code: "early25", percentOff: 25 });
    expect(created.status).toBe(201);
    expect(created.body.data.code).toBe("EARLY25");

    const list = await api().get(`/api/v1/events/${event.id}/promos`).set(authHeader(seller.user));
    expect(list.body.data).toHaveLength(1);

    const off = await api()
      .patch(`/api/v1/events/${event.id}/promos/${created.body.data.id}`)
      .set(authHeader(seller.user))
      .send({ isActive: false });
    expect(off.body.data.isActive).toBe(false);

    const gone = await api().delete(`/api/v1/events/${event.id}/promos/${created.body.data.id}`).set(authHeader(seller.user));
    expect(gone.body.data.deleted).toBe(true);
  });

  it("rejects a duplicate code, a code with both discount kinds, and a code on someone else's event", async () => {
    const { seller, event } = await setup();
    expect((await makePromo(seller, event.id, { code: "SAVE10", percentOff: 10 })).status).toBe(201);
    expect((await makePromo(seller, event.id, { code: "save10", percentOff: 5 })).status).toBe(409);
    expect((await makePromo(seller, event.id, { code: "BOTH", percentOff: 5, amountOffCents: 100 })).status).toBe(400);

    const other = await createSeller();
    expect((await makePromo(other, event.id, { code: "STEAL", percentOff: 50 })).status).toBe(403);

    const buyer = await createUser("USER");
    expect((await makePromo({ user: buyer }, event.id, { code: "NOPE", percentOff: 50 })).status).toBe(403);
  });

  it("keeps a used code for the records and only switches it off when deleted", async () => {
    const { seller, event, ticket } = await setup();
    const promo = (await makePromo(seller, event.id, { code: "USED1", percentOff: 10 })).body.data;
    const buyer = await createUser("USER");
    expect((await orderWith(buyer, ticket.id, 1, "USED1")).status).toBe(201);

    const res = await api().delete(`/api/v1/events/${event.id}/promos/${promo.id}`).set(authHeader(seller.user));
    expect(res.body.data).toEqual({ deleted: false, deactivated: true });
    expect((await prisma.promoCode.findUniqueOrThrow({ where: { id: promo.id } })).isActive).toBe(false);
  });
});

describe("using a promo code", () => {
  it("takes a percentage off the order and keeps line subtotals equal to the total", async () => {
    const { seller, event, ticket } = await setup({ priceCents: 10_000 });
    await makePromo(seller, event.id, { code: "QUARTER", percentOff: 25 });
    const buyer = await createUser("USER");

    const res = await orderWith(buyer, ticket.id, 2, "quarter");
    expect(res.status).toBe(201);
    expect(res.body.data.discountCents).toBe(5_000);
    expect(res.body.data.totalCents).toBe(15_000);
    const lines = res.body.data.items.reduce((sum: number, i: { subtotalCents: number }) => sum + i.subtotalCents, 0);
    expect(lines).toBe(15_000);
  });

  it("charges whole shillings for KES", async () => {
    const { seller, event, ticket } = await setup({ priceCents: 12_300, currency: "KES" });
    await makePromo(seller, event.id, { code: "TENOFF", percentOff: 10 });
    const buyer = await createUser("USER");

    const res = await orderWith(buyer, ticket.id, 1, "TENOFF");
    expect(res.body.data.totalCents).toBe(11_100);
    expect(res.body.data.totalCents % 100).toBe(0);
  });

  it("issues tickets at once when a 100% code makes the order free", async () => {
    const { seller, event, ticket } = await setup();
    await makePromo(seller, event.id, { code: "FREEPASS", percentOff: 100 });
    const buyer = await createUser("USER");

    const res = await orderWith(buyer, ticket.id, 2, "FREEPASS");
    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe("PAID");
    expect(res.body.data.tickets).toHaveLength(2);
  });

  it("gives the seller's ledger the discounted amount, not the list price", async () => {
    const { seller, event, ticket } = await setup({ priceCents: 10_000 });
    await makePromo(seller, event.id, { code: "HALF", percentOff: 50 });
    const buyer = await createUser("USER");

    const order = (await orderWith(buyer, ticket.id, 2, "HALF")).body.data;
    expect(order.totalCents).toBe(10_000);
    expect((await payOrder(order)).status).toBe(200);
    await postSaleEntries(order.id);

    const sale = await prisma.ledgerEntry.findFirstOrThrow({ where: { orderId: order.id, type: "SALE" } });
    expect(sale.amountCents).toBe(10_000);
  });

  it("refuses unknown, switched-off, not-yet-started and expired codes", async () => {
    const { seller, event, ticket } = await setup();
    const off = (await makePromo(seller, event.id, { code: "OFFCODE", percentOff: 10 })).body.data;
    await api().patch(`/api/v1/events/${event.id}/promos/${off.id}`).set(authHeader(seller.user)).send({ isActive: false });
    await makePromo(seller, event.id, { code: "SOON", percentOff: 10, startsAt: inDays(2).toISOString() });
    await prisma.promoCode.create({
      data: { eventId: event.id, code: "OLDCODE", percentOff: 10, endsAt: inDays(-1) },
    });
    const buyer = await createUser("USER");

    for (const code of ["NOSUCH", "OFFCODE", "SOON", "OLDCODE"]) {
      expect((await orderWith(buyer, ticket.id, 1, code)).status, code).toBe(400);
    }
  });

  it("does not accept a code from a different event", async () => {
    const a = await setup();
    const b = await setup();
    await makePromo(a.seller, a.event.id, { code: "ONLYA", percentOff: 20 });
    const buyer = await createUser("USER");
    expect((await orderWith(buyer, b.ticket.id, 1, "ONLYA")).status).toBe(400);
  });

  it("stops at the use limit, and gives the use back when an unpaid order is cancelled", async () => {
    const { seller, event, ticket } = await setup();
    const promo = (await makePromo(seller, event.id, { code: "ONLYONE", percentOff: 10, maxUses: 1 })).body.data;
    const [a, b, c] = await Promise.all([createUser("USER"), createUser("USER"), createUser("USER")]);

    const first = await orderWith(a, ticket.id, 1, "ONLYONE");
    expect(first.status).toBe(201);
    expect((await orderWith(b, ticket.id, 1, "ONLYONE")).status).toBe(400);

    await cancelOrder(a.id, first.body.data.id);
    expect((await prisma.promoCode.findUniqueOrThrow({ where: { id: promo.id } })).usedCount).toBe(0);
    expect((await orderWith(c, ticket.id, 1, "ONLYONE")).status).toBe(201);
  });

  it("never goes past the use limit when many buyers try at the same moment", async () => {
    const { seller, event, ticket } = await setup({ quantity: 50 });
    const promo = (await makePromo(seller, event.id, { code: "RACE", percentOff: 10, maxUses: 3 })).body.data;
    const buyers = await Promise.all(Array.from({ length: 10 }, () => createUser("USER")));

    const results = await Promise.all(buyers.map((u) => orderWith(u, ticket.id, 1, "RACE")));
    expect(results.filter((r) => r.status === 201)).toHaveLength(3);
    expect((await prisma.promoCode.findUniqueOrThrow({ where: { id: promo.id } })).usedCount).toBe(3);
  });

  it("lets one buyer use a code only as often as the per-buyer limit allows", async () => {
    const { seller, event, ticket } = await setup();
    await makePromo(seller, event.id, { code: "ONCE", percentOff: 10 });
    const buyer = await createUser("USER");

    expect((await orderWith(buyer, ticket.id, 1, "ONCE")).status).toBe(201);
    expect((await orderWith(buyer, ticket.id, 1, "ONCE")).status).toBe(400);
  });

  it("previews the discount at checkout without using the code", async () => {
    const { seller, event, ticket } = await setup({ priceCents: 10_000 });
    const promo = (await makePromo(seller, event.id, { code: "PREVIEW", amountOffCents: 3_000, maxUses: 1 })).body.data;
    const buyer = await createUser("USER");

    const res = await api()
      .post(`/api/v1/events/${event.id}/promos/check`)
      .set(authHeader(buyer))
      .send({ code: "preview", items: [{ ticketTypeId: ticket.id, quantity: 2 }] });
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ subtotalCents: 20_000, discountCents: 3_000, totalCents: 17_000 });
    expect((await prisma.promoCode.findUniqueOrThrow({ where: { id: promo.id } })).usedCount).toBe(0);
  });
});
// ==========================================
// END OF FILE: backend/tests/promos.test.ts
// ==========================================