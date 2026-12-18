// ==========================================
// FILE: backend/tests/tax.test.ts
// PURPOSE: VAT: the maths, organiser settings, VAT kept on each order, receipts, and the tax report with its CSV file.
// ==========================================
import { beforeEach, describe, expect, it } from "vitest";
import { prisma } from "../src/config/database";
import { csvCell, isValidPin, majorUnits, toCsv, vatInside } from "../src/modules/tax/tax.rules";
import { api, authHeader, createEventWithTicket, createSeller, createUser, payOrder, resetDb } from "./helpers";

beforeEach(resetDb);

type Person = { id: string; email: string; role: "USER" | "SELLER" | "ADMIN" };
const PIN = "P051234567Z";

// An organiser with an event whose tickets cost 116.00, and (optionally) VAT switched on through the real settings endpoint.
async function setup(opts: { vat?: boolean; title?: string } = {}) {
  const seller = await createSeller();
  const { event, ticket } = await createEventWithTicket({ sellerProfileId: seller.profile.id, quantity: 100, priceCents: 11_600 });
  if (opts.title) await prisma.event.update({ where: { id: event.id }, data: { title: opts.title } });
  if (opts.vat) {
    const res = await api().put("/api/v1/tax/settings").set(authHeader(seller.user)).send({ kraPin: PIN, vatRegistered: true, vatRatePercent: 16 });
    expect(res.status).toBe(200);
  }
  return { seller, event, ticket };
}

async function buyAndPay(buyer: Person, ticketTypeId: string, quantity: number, promoCode?: string) {
  const res = await api().post("/api/v1/orders").set(authHeader(buyer)).send({ items: [{ ticketTypeId, quantity }], promoCode });
  expect(res.status).toBe(201);
  if (res.body.data.status !== "PAID") expect((await payOrder(res.body.data)).status).toBe(200);
  return res.body.data as { id: string; reference: string; totalCents: number };
}

describe("VAT rules", () => {
  it("finds the VAT inside a price that includes it", () => {
    expect(vatInside(11_600, 1600)).toBe(1_600);
    expect(vatInside(10_000, 1600)).toBe(1_379); // 10000 x 16 / 116 = 1379.3
    expect(vatInside(10_000, 0)).toBe(0);
    expect(vatInside(0, 1600)).toBe(0);
  });

  it("checks a KRA PIN", () => {
    expect(isValidPin("P051234567Z")).toBe(true);
    expect(isValidPin(" a123456789b ")).toBe(true);
    expect(isValidPin("123456789")).toBe(false);
    expect(isValidPin("P05123456Z")).toBe(false);
  });

  it("writes money without a thousands separator", () => {
    expect(majorUnits(123_456)).toBe("1234.56");
    expect(majorUnits(5)).toBe("0.05");
    expect(majorUnits(-250)).toBe("-2.50");
  });

  it("makes CSV safe to open in a spreadsheet", () => {
    expect(csvCell('He said "hi", twice')).toBe('"He said ""hi"", twice"');
    expect(csvCell("=HYPERLINK(\"http://evil\")")).toBe("\"'=HYPERLINK(\"\"http://evil\"\")\"");
    expect(csvCell("+1")).toBe("'+1");
    expect(csvCell(-5)).toBe("-5"); // a real number is left alone
    expect(toCsv([["a", "b"], [1, 2]])).toBe("a,b\r\n1,2\r\n");
  });
});

describe("tax settings", () => {
  it("saves a PIN and VAT rate, and reads them back", async () => {
    const seller = await createSeller();
    const put = await api().put("/api/v1/tax/settings").set(authHeader(seller.user)).send({ kraPin: "p051234567z", vatRegistered: true, vatRatePercent: 16 });
    expect(put.status).toBe(200);
    expect(put.body.data).toMatchObject({ kraPin: PIN, vatRegistered: true, vatRatePercent: 16 });

    const get = await api().get("/api/v1/tax/settings").set(authHeader(seller.user));
    expect(get.body.data.kraPin).toBe(PIN);
  });

  it("refuses VAT without a PIN, and a PIN in the wrong shape", async () => {
    const seller = await createSeller();
    const noPin = await api().put("/api/v1/tax/settings").set(authHeader(seller.user)).send({ vatRegistered: true });
    expect(noPin.status).toBe(400);
    const badPin = await api().put("/api/v1/tax/settings").set(authHeader(seller.user)).send({ kraPin: "12345", vatRegistered: false });
    expect(badPin.status).toBe(400);
  });

  it("is for organisers only", async () => {
    const buyer = await createUser("USER");
    expect((await api().get("/api/v1/tax/settings").set(authHeader(buyer))).status).toBe(403);
    expect((await api().get("/api/v1/tax/settings")).status).toBe(401);
  });
});

describe("VAT on orders and receipts", () => {
  it("keeps the VAT inside each order line when the organiser charges it", async () => {
    const { event, ticket } = await setup({ vat: true });
    const buyer = await createUser("USER");
    const order = await buyAndPay(buyer, ticket.id, 2);

    const item = await prisma.orderItem.findFirstOrThrow({ where: { orderId: order.id } });
    expect(item).toMatchObject({ subtotalCents: 23_200, vatBps: 1600, vatCents: 3_200 });
    expect(event.id).toBeTruthy();
  });

  it("keeps no VAT when the organiser does not charge it", async () => {
    const { ticket } = await setup();
    const buyer = await createUser("USER");
    const order = await buyAndPay(buyer, ticket.id, 1);
    expect(await prisma.orderItem.findFirstOrThrow({ where: { orderId: order.id } })).toMatchObject({ vatBps: 0, vatCents: 0 });
  });

  it("works the VAT out on what was really paid after a promo code", async () => {
    const { seller, event, ticket } = await setup({ vat: true });
    await api().post(`/api/v1/events/${event.id}/promos`).set(authHeader(seller.user)).send({ code: "HALF", percentOff: 50 });
    const buyer = await createUser("USER");
    const order = await buyAndPay(buyer, ticket.id, 2, "HALF");

    const item = await prisma.orderItem.findFirstOrThrow({ where: { orderId: order.id } });
    expect(item.subtotalCents).toBe(11_600); // 23,200 less half
    expect(item.vatCents).toBe(1_600);
  });

  it("does not change an old order when the organiser later changes the rate", async () => {
    const { seller, ticket } = await setup({ vat: true });
    const buyer = await createUser("USER");
    const order = await buyAndPay(buyer, ticket.id, 1);

    await api().put("/api/v1/tax/settings").set(authHeader(seller.user)).send({ vatRegistered: false });
    expect(await prisma.orderItem.findFirstOrThrow({ where: { orderId: order.id } })).toMatchObject({ vatBps: 1600, vatCents: 1_600 });
  });

  it("shows the VAT and the organiser's PIN on the buyer's receipt", async () => {
    const { ticket } = await setup({ vat: true });
    const buyer = await createUser("USER");
    const order = await buyAndPay(buyer, ticket.id, 1);

    const res = await api().get(`/api/v1/receipts/${order.id}`).set(authHeader(buyer));
    expect(res.status).toBe(200);
    expect(res.body.data.vatCents).toBe(1_600);
    expect(res.body.data.lines[0]).toMatchObject({ vatBps: 1600, vatCents: 1_600, organizerPin: PIN });
  });

  it("does not show a PIN on a receipt with no VAT", async () => {
    const { ticket } = await setup();
    const buyer = await createUser("USER");
    const order = await buyAndPay(buyer, ticket.id, 1);

    const res = await api().get(`/api/v1/receipts/${order.id}`).set(authHeader(buyer));
    expect(res.body.data.vatCents).toBe(0);
    expect(res.body.data.lines[0].organizerPin).toBeNull();
  });
});

describe("VAT report", () => {
  it("adds up paid orders for the period with gross, VAT and net", async () => {
    const { seller, ticket } = await setup({ vat: true });
    const [a, b] = await Promise.all([createUser("USER"), createUser("USER")]);
    await buyAndPay(a, ticket.id, 2);
    await buyAndPay(b, ticket.id, 1);

    const res = await api().get("/api/v1/tax/report").set(authHeader(seller.user));
    expect(res.status).toBe(200);
    expect(res.headers["cache-control"]).toContain("no-store");
    expect(res.body.data.rows).toHaveLength(2);
    expect(res.body.data.currencies[0]).toMatchObject({ orders: 2, tickets: 3, grossCents: 34_800, vatCents: 4_800, netCents: 30_000 });
  });

  it("leaves refunded orders out of the sales and reports them separately", async () => {
    const { seller, ticket } = await setup({ vat: true });
    const [a, b] = await Promise.all([createUser("USER"), createUser("USER")]);
    await buyAndPay(a, ticket.id, 1);
    const refunded = await buyAndPay(b, ticket.id, 1);
    await prisma.order.update({ where: { id: refunded.id }, data: { status: "REFUNDED", refundedAt: new Date() } });

    const res = await api().get("/api/v1/tax/report").set(authHeader(seller.user));
    expect(res.body.data.currencies[0]).toMatchObject({ orders: 1, grossCents: 11_600, vatCents: 1_600, refundedGrossCents: 11_600, refundedVatCents: 1_600 });
  });

  it("only includes orders paid inside the chosen days", async () => {
    const { seller, ticket } = await setup({ vat: true });
    const buyer = await createUser("USER");
    await buyAndPay(buyer, ticket.id, 1);

    const past = await api().get("/api/v1/tax/report?from=2020-01-01&to=2020-01-31").set(authHeader(seller.user));
    expect(past.body.data.rows).toHaveLength(0);
    expect(past.body.data.currencies).toEqual([]);
  });

  it("refuses a bad or very long period", async () => {
    const { seller } = await setup();
    expect((await api().get("/api/v1/tax/report?from=2026-12-31&to=2026-12-01").set(authHeader(seller.user))).status).toBe(400);
    expect((await api().get("/api/v1/tax/report?from=nope").set(authHeader(seller.user))).status).toBe(400);
    expect((await api().get("/api/v1/tax/report?from=2024-01-01&to=2026-12-31").set(authHeader(seller.user))).status).toBe(400);
  });

  it("shows an organiser only their own sales", async () => {
    const mine = await setup({ vat: true });
    const other = await setup({ vat: true });
    const buyer = await createUser("USER");
    await buyAndPay(buyer, other.ticket.id, 1);

    const res = await api().get("/api/v1/tax/report").set(authHeader(mine.seller.user));
    expect(res.body.data.rows).toHaveLength(0);
  });

  it("downloads as a CSV file, with formulas in event names made harmless", async () => {
    const { seller, ticket } = await setup({ vat: true, title: "=SUM(A1:A9) Night" });
    const buyer = await createUser("USER");
    await buyAndPay(buyer, ticket.id, 1);

    const res = await api().get("/api/v1/tax/report.csv").set(authHeader(seller.user));
    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toContain("text/csv");
    expect(res.headers["content-disposition"]).toContain("attachment");
    expect(res.text).toContain(PIN);
    expect(res.text).toContain("116.00,16.00,100.00");
    expect(res.text).toContain("'=SUM(A1:A9) Night");
    expect(res.text).not.toMatch(/,=SUM/);
  });
});
// ==========================================
// END OF FILE: backend/tests/tax.test.ts
// ==========================================