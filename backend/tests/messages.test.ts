// ==========================================
// FILE: backend/tests/messages.test.ts
// PURPOSE: Messages to ticket holders: who receives one, safe text, the daily limit, test sends, and who may send.
// ==========================================
import { beforeEach, describe, expect, it } from "vitest";
import { prisma } from "../src/config/database";
import { organizerMessageEmail } from "../src/utils/messageTemplates";
import { api, authHeader, createEventWithTicket, createSeller, createUser, placeOrder, resetDb } from "./helpers";

beforeEach(resetDb);

type Person = { id: string; email: string; role: "USER" | "SELLER" | "ADMIN" };

// A live event with free tickets, so a "purchase" issues the ticket at once.
async function setup() {
  const seller = await createSeller();
  const { event, ticket } = await createEventWithTicket({ sellerProfileId: seller.profile.id, quantity: 100, priceCents: 0 });
  return { seller, event, ticket };
}

async function holder(ticketTypeId: string, quantity = 1): Promise<Person> {
  const user = await createUser("USER");
  expect((await placeOrder(user, [{ ticketTypeId, quantity }])).status).toBe(201);
  return user;
}

const message = { subject: "The venue has changed", body: "We have moved to the main hall. Doors open at 6 pm." };
const send = (user: Person, eventId: string, body: Record<string, unknown> = message) =>
  api().post(`/api/v1/events/${eventId}/messages`).set(authHeader(user)).send(body);

describe("who gets the message", () => {
  it("sends one email to each person who holds a ticket, however many tickets they hold", async () => {
    const { seller, event, ticket } = await setup();
    const a = await holder(ticket.id, 3);
    const b = await holder(ticket.id, 1);

    const res = await send(seller.user, event.id);
    expect(res.status).toBe(201);
    expect(res.body.data.recipientCount).toBe(2);

    const queued = await prisma.emailOutbox.findMany({ where: { subject: message.subject } });
    expect(queued.map((q) => q.toEmail).sort()).toEqual([a.email, b.email].sort());
    expect(queued.every((q) => q.status === "PENDING")).toBe(true);
  });

  it("leaves out people whose tickets were all voided, and people who hold tickets to other events", async () => {
    const { seller, event, ticket } = await setup();
    const kept = await holder(ticket.id);
    const voided = await holder(ticket.id);
    await prisma.ticket.updateMany({ where: { userId: voided.id }, data: { status: "VOID" } });

    const other = await setup();
    await holder(other.ticket.id);

    const res = await send(seller.user, event.id);
    expect(res.body.data.recipientCount).toBe(1);
    const queued = await prisma.emailOutbox.findMany({ where: { subject: message.subject } });
    expect(queued.map((q) => q.toEmail)).toEqual([kept.email]);
  });

  it("shows how many people would get it", async () => {
    const { seller, event, ticket } = await setup();
    await holder(ticket.id);
    await holder(ticket.id);
    const res = await api().get(`/api/v1/events/${event.id}/messages/audience`).set(authHeader(seller.user));
    expect(res.body.data.count).toBe(2);
  });

  it("refuses when nobody holds a ticket yet", async () => {
    const { seller, event } = await setup();
    const res = await send(seller.user, event.id);
    expect(res.status).toBe(400);
    expect(res.body.message).toContain("Nobody holds");
  });

  it("refuses for an event that is not on sale", async () => {
    const { seller, event, ticket } = await setup();
    await holder(ticket.id);
    await prisma.event.update({ where: { id: event.id }, data: { status: "DRAFT" } });
    expect((await send(seller.user, event.id)).status).toBe(400);
  });
});

describe("what the email contains", () => {
  it("shows the organiser's text as plain text, so it cannot carry HTML or clickable links", async () => {
    const { seller, event, ticket } = await setup();
    await holder(ticket.id);
    await send(seller.user, event.id, {
      subject: "Update",
      body: 'Click <a href="http://evil.example/login">here</a> <script>alert(1)</script>\nSecond line http://evil.example',
    });

    const row = await prisma.emailOutbox.findFirstOrThrow({ where: { subject: "Update" } });
    expect(row.html).not.toContain("<script>");
    expect(row.html).not.toContain('href="http://evil');
    expect(row.html).toContain("&lt;script&gt;");
    expect(row.html).toContain("Second line http://evil.example");
    expect(row.html).toContain("<br/>");
  });

  it("says who it is from and why the person received it", () => {
    const email = organizerMessageEmail({
      name: "Amina",
      eventTitle: "Night  Out",
      organizerName: "Acme Events",
      organizerEmail: "hello@acme.dev",
      subject: "Doors  open early",
      body: "See you there",
    });
    expect(email.subject).toBe("Doors open early");
    expect(email.text).toContain("you hold a ticket to Night Out");
    expect(email.text).toContain("Acme Events");
    expect(email.text).toContain("hello@acme.dev");
  });
});

describe("limits", () => {
  it("allows three real messages a day per event, then refuses", async () => {
    const { seller, event, ticket } = await setup();
    await holder(ticket.id);

    for (let i = 0; i < 3; i++) expect((await send(seller.user, event.id)).status).toBe(201);
    const fourth = await send(seller.user, event.id);
    expect(fourth.status).toBe(429);

    const list = await api().get(`/api/v1/events/${event.id}/messages`).set(authHeader(seller.user));
    expect(list.body.data.items).toHaveLength(3);
    expect(list.body.data.left).toBe(0);
  });

  it("does not count a test, and records nothing for it", async () => {
    const { seller, event, ticket } = await setup();
    await holder(ticket.id);

    for (let i = 0; i < 5; i++) {
      const res = await send(seller.user, event.id, { ...message, testOnly: true });
      expect(res.status).toBe(200);
      expect(res.body.data.test).toBe(true);
    }
    expect(await prisma.eventMessage.count()).toBe(0);
    expect(await prisma.emailOutbox.count()).toBe(0);
    expect((await send(seller.user, event.id)).status).toBe(201);
  });

  it("refuses text that is too short, and a subject with a line break", async () => {
    const { seller, event, ticket } = await setup();
    await holder(ticket.id);
    expect((await send(seller.user, event.id, { subject: "Hi there", body: "short" })).status).toBe(400);
    expect((await send(seller.user, event.id, { subject: "Line one\nBcc: x@y.z", body: message.body })).status).toBe(400);
  });
});

describe("who may send", () => {
  it("is only for the organiser of the event and admins", async () => {
    const { seller, event, ticket } = await setup();
    const buyer = await holder(ticket.id);
    const other = await createSeller();
    const admin = await createUser("ADMIN");

    expect((await send(other.user, event.id)).status).toBe(403);
    expect((await send(buyer, event.id)).status).toBe(403);
    expect((await api().post(`/api/v1/events/${event.id}/messages`).send(message)).status).toBe(401);
    expect((await send(admin, event.id)).status).toBe(201);
    expect((await send(seller.user, event.id)).status).toBe(201);
  });
});
// ==========================================
// END OF FILE: backend/tests/messages.test.ts
// ==========================================