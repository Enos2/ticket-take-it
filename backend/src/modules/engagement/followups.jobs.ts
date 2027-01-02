// ==========================================
// FILE: backend/src/modules/engagement/followups.jobs.ts
// PURPOSE: Background emails: ask attendees for a review after an event, and send organisers yesterday's sales each morning.
// ==========================================
import { prisma } from "../../config/database";
import { env } from "../../config/env";
import { sendEmail } from "../../utils/email";

const HOUR = 60 * 60 * 1000;
const NAIROBI = 3 * HOUR;
const site = () => env.APP_URL.replace(/\/+$/, "");
const escapeHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const pause = () => new Promise((resolve) => setTimeout(resolve, env.NODE_ENV === "test" ? 0 : 600));
const send = (to: string, subject: string, text: string) =>
  sendEmail({ to, subject, text, html: `<p style="white-space:pre-line">${escapeHtml(text)}</p>` });

// The audit log doubles as the record of what was already sent, so nothing goes out twice.
async function claim(action: string, targetId: string, summary: string): Promise<boolean> {
  if (await prisma.auditLog.findFirst({ where: { action, targetId }, select: { id: true } })) return false;
  await prisma.auditLog.create({ data: { action, targetId, targetType: "system", summary } });
  return true;
}

// From 12 hours to 3 days after an event ends, everyone who got in is asked once for a review.
export async function sendReviewInvites(now = new Date()): Promise<number> {
  const events = await prisma.event.findMany({
    where: {
      status: { in: ["PUBLISHED", "SOLD_OUT", "COMPLETED"] },
      endsAt: { lt: new Date(now.getTime() - 12 * HOUR), gt: new Date(now.getTime() - 72 * HOUR) },
    },
    select: { id: true, title: true, slug: true },
    take: 20,
  });

  let sent = 0;
  for (const event of events) {
    if (!(await claim("system.review_invite", event.id, `Review invitations for ${event.title}`))) continue;
    const attendees = await prisma.ticket.findMany({
      where: { eventId: event.id, status: "USED" },
      distinct: ["userId"],
      select: { user: { select: { email: true } } },
    });
    for (const { user } of attendees) {
      await send(user.email, `How was ${event.title}?`, `Thank you for coming to ${event.title}.\n\nTell others how it was:\n${site()}/events/${event.slug}`);
      sent += 1;
      await pause();
    }
  }
  return sent;
}

// Once a day after 8am Nairobi time, each organiser with sales yesterday gets the totals.
export async function sendDailySummaries(now = new Date()): Promise<number> {
  const local = new Date(now.getTime() + NAIROBI);
  if (local.getUTCHours() < 8) return 0;
  const midnight = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate()) - NAIROBI;
  const day = new Date(midnight - 24 * HOUR + NAIROBI).toISOString().slice(0, 10);

  const items = await prisma.orderItem.findMany({
    where: { order: { status: "PAID", isComp: false, paidAt: { gte: new Date(midnight - 24 * HOUR), lt: new Date(midnight) } } },
    select: {
      quantity: true,
      subtotalCents: true,
      order: { select: { currency: true } },
      ticketType: { select: { event: { select: { title: true, sellerId: true, seller: { select: { businessEmail: true } } } } } },
    },
  });

  // Seller, then "event and currency", so different currencies are never added together.
  const sellers = new Map<string, { email: string; lines: Map<string, { tickets: number; cents: number; title: string; currency: string }> }>();
  for (const item of items) {
    const { event } = item.ticketType;
    const seller = sellers.get(event.sellerId) ?? { email: event.seller.businessEmail, lines: new Map() };
    const key = `${event.title}|${item.order.currency}`;
    const line = seller.lines.get(key) ?? { tickets: 0, cents: 0, title: event.title, currency: item.order.currency };
    line.tickets += item.quantity;
    line.cents += item.subtotalCents;
    seller.lines.set(key, line);
    sellers.set(event.sellerId, seller);
  }

  let sent = 0;
  for (const [sellerId, seller] of sellers) {
    if (!(await claim("system.daily_summary", `${sellerId}:${day}`, `Sales summary for ${day}`))) continue;
    const text = [...seller.lines.values()]
      .map((l) => `${l.title}: ${l.tickets} tickets, ${l.currency} ${(l.cents / 100).toLocaleString("en-KE")}`)
      .join("\n");
    await send(seller.email, `Your sales on ${day}`, `${text}\n\nFull details: ${site()}/seller`);
    sent += 1;
    await pause();
  }
  return sent;
}
// ==========================================
// END OF FILE: backend/src/modules/engagement/followups.jobs.ts
// ==========================================