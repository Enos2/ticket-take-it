// ==========================================
// FILE: backend/tests/limits.test.ts
// PURPOSE: Abuse limits: how many unpaid orders one person can hold, and the per-person limit on checking promo codes.
// ==========================================
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { cancelOrder, MAX_OPEN_ORDERS_PER_USER } from "../src/modules/orders/orders.service";
import { api, authHeader, createEventWithTicket, createSeller, createUser, placeOrder, resetDb } from "./helpers";

beforeEach(resetDb);

async function paidEvent() {
  const seller = await createSeller();
  const { event, ticket } = await createEventWithTicket({ sellerProfileId: seller.profile.id, quantity: 50, priceCents: 10_000 });
  return { seller, event, ticket };
}

describe("open orders per person", () => {
  it("lets a person hold a few unpaid orders and refuses the next one", async () => {
    const { ticket } = await paidEvent();
    const buyer = await createUser("USER");

    for (let i = 0; i < MAX_OPEN_ORDERS_PER_USER; i++) {
      expect((await placeOrder(buyer, [{ ticketTypeId: ticket.id, quantity: 1 }])).status).toBe(201);
    }
    const refused = await placeOrder(buyer, [{ ticketTypeId: ticket.id, quantity: 1 }]);
    expect(refused.status).toBe(409);
    expect(refused.body.message).toContain("unpaid orders");
  });

  it("frees a place when an order is cancelled, and does not affect other people", async () => {
    const { ticket } = await paidEvent();
    const [a, b] = await Promise.all([createUser("USER"), createUser("USER")]);

    const ids: string[] = [];
    for (let i = 0; i < MAX_OPEN_ORDERS_PER_USER; i++) {
      ids.push((await placeOrder(a, [{ ticketTypeId: ticket.id, quantity: 1 }])).body.data.id);
    }
    expect((await placeOrder(b, [{ ticketTypeId: ticket.id, quantity: 1 }])).status).toBe(201);

    await cancelOrder(a.id, ids[0]);
    expect((await placeOrder(a, [{ ticketTypeId: ticket.id, quantity: 1 }])).status).toBe(201);
  });

  it("holds even when many orders are sent at the same moment", async () => {
    const { ticket } = await paidEvent();
    const buyer = await createUser("USER");

    const results = await Promise.all(Array.from({ length: 8 }, () => placeOrder(buyer, [{ ticketTypeId: ticket.id, quantity: 1 }])));
    expect(results.filter((r) => r.status === 201)).toHaveLength(MAX_OPEN_ORDERS_PER_USER);
  });

  it("does not count free orders, which are paid at once", async () => {
    const seller = await createSeller();
    const { ticket } = await createEventWithTicket({ sellerProfileId: seller.profile.id, quantity: 50, priceCents: 0 });
    const buyer = await createUser("USER");

    for (let i = 0; i < MAX_OPEN_ORDERS_PER_USER + 2; i++) {
      expect((await placeOrder(buyer, [{ ticketTypeId: ticket.id, quantity: 1 }])).status).toBe(201);
    }
  });
});

describe("per-person rate limits", () => {
  // The limiters are off in tests unless this is set.
  beforeAll(() => {
    process.env.ENABLE_RATE_LIMIT_TESTS = "true";
  });
  afterAll(() => {
    delete process.env.ENABLE_RATE_LIMIT_TESTS;
  });

  it("stops someone who keeps trying promo codes, and leaves other people alone", async () => {
    const { event, ticket } = await paidEvent();
    const [guesser, other] = await Promise.all([createUser("USER"), createUser("USER")]);
    const check = (user: { id: string; email: string; role: "USER" | "SELLER" | "ADMIN" }) =>
      api()
        .post(`/api/v1/events/${event.id}/promos/check`)
        .set(authHeader(user))
        .send({ code: "GUESS", items: [{ ticketTypeId: ticket.id, quantity: 1 }] });

    for (let i = 0; i < 20; i++) expect((await check(guesser)).status).toBe(400); // not a real code
    const blocked = await check(guesser);
    expect(blocked.status).toBe(429);
    expect(blocked.body.message).toContain("promo code attempts");

    expect((await check(other)).status).toBe(400); // their own allowance is untouched
  });
});
// ==========================================
// END OF FILE: backend/tests/limits.test.ts
// ==========================================