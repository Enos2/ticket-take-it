// ==========================================
// FILE: scripts/add-phases-and-promoters.mjs
// PURPOSE: Run once: lets any ticket type be a release phase, and records which promoter's link brought each order.
// ==========================================
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const files = new Map();
const read = (f) => files.get(f) ?? readFileSync(f, "utf8").replace(/\r\n/g, "\n");
// Nothing is written until every edit has found its place.
function swap(file, from, to) {
  const text = read(file);
  if (!text.includes(from)) throw new Error(`Could not find the expected code in ${file}. Nothing was changed.`);
  files.set(file, text.replace(from, () => to));
}

const M = "backend/src/modules/";
if (read("backend/prisma/schema.prisma").includes("  referral ")) {
  console.log("Already added. Nothing to do.");
  process.exit(0);
}

// ---- release phases ----
const ts = M + "tickets/tickets.schema.ts";
swap(ts, '    if (d.tier === "EARLY_BIRD") {\n      if (!d.startsAt || !d.endsAt) {', '    if (d.tier === "EARLY_BIRD" || d.startsAt || d.endsAt) {\n      if (!d.startsAt || !d.endsAt) {');
swap(ts, '    const isEarlyBird = d.tier === "EARLY_BIRD";\n', "");
swap(ts, "      startsAt: isEarlyBird ? d.startsAt : undefined,\n      endsAt: isEarlyBird ? d.endsAt : undefined,\n", "");
const tv = M + "tickets/tickets.service.ts";
swap(tv, '    if (ticket.tier === "EARLY_BIRD") {\n', '    if (ticket.tier === "EARLY_BIRD" || input.startsAt !== undefined || input.endsAt !== undefined) {\n');
swap(tv, '    } else if (input.startsAt !== undefined || input.endsAt !== undefined) {\n      throw ApiError.badRequest("Date windows only apply to early bird tickets");\n    }\n', "    }\n");
const os = M + "orders/orders.service.ts";
swap(
  os,
  `      if (ticket.tier === "EARLY_BIRD") {
        if (ticket.startsAt && now < ticket.startsAt) {
          throw ApiError.badRequest(\`Early bird sales for \${ticket.name} have not started yet.\`);
        }
        if (ticket.endsAt && now > ticket.endsAt) {
          throw ApiError.badRequest(\`Early bird sales for \${ticket.name} have ended.\`);
        }
      }
`,
  `      if (ticket.startsAt && now < ticket.startsAt) {
        throw ApiError.badRequest(\`Sales for \${ticket.name} have not started yet.\`);
      }
      if (ticket.endsAt && now > ticket.endsAt) {
        throw ApiError.badRequest(\`Sales for \${ticket.name} have ended.\`);
      }
`
);
swap(M + "events/capacity.service.ts", '!(t.tier === "EARLY_BIRD" && t.endsAt && t.endsAt < now)', "!(t.endsAt && t.endsAt < now)");
swap(M + "events/moderation.service.ts", '!(t.tier === "EARLY_BIRD" && t.endsAt && t.endsAt <= now)', "!(t.endsAt && t.endsAt <= now)");
swap(M + "events/events.service.ts", 'where: { eventId, tier: "EARLY_BIRD", endsAt: { gt: endsAt } },', "where: { eventId, endsAt: { gt: endsAt } },");

// ---- promoter tracking ----
swap("backend/prisma/schema.prisma", "  discountCents        Int         @default(0) //", "  referral             String?\n  discountCents        Int         @default(0) //");
const oc = M + "orders/orders.controller.ts";
swap(
  oc,
  "    const data = await service.createOrder(req.user.sub, req.body);\n",
  `    const data = await service.createOrder(req.user.sub, req.body);
    // Which promoter's link brought this buyer. A problem here must never fail the order.
    const referral = req.get("x-referral");
    if (referral && /^[a-z0-9-]{2,30}$/.test(referral)) {
      await prisma.order.update({ where: { id: data.id }, data: { referral } }).catch(() => undefined);
    }
`
);
files.set(oc, 'import { prisma } from "../../config/database";\n' + read(oc));
swap(
  M + "events/extras.routes.ts",
  '// ---- organiser and admin ----\n',
  `// ---- organiser and admin ----
// Paid sales brought in by each promoter link.
router.get(
  "/promoters",
  ...guard,
  managed(async (_req, res, eventId) => {
    const orders = await prisma.order.findMany({
      where: { status: "PAID", referral: { not: null }, items: { some: { ticketType: { eventId } } } },
      select: { referral: true, currency: true, items: { where: { ticketType: { eventId } }, select: { quantity: true, subtotalCents: true } } },
    });
    const totals = new Map<string, { name: string; orders: number; tickets: number; revenueCents: number; currency: string }>();
    for (const o of orders) {
      const row = totals.get(o.referral!) ?? { name: o.referral!, orders: 0, tickets: 0, revenueCents: 0, currency: o.currency };
      row.orders += 1;
      for (const item of o.items) {
        row.tickets += item.quantity;
        row.revenueCents += item.subtotalCents;
      }
      totals.set(row.name, row);
    }
    res.json({ success: true, data: [...totals.values()].sort((a, b) => b.revenueCents - a.revenueCents) });
  })
);

`
);

for (const [file, text] of files) writeFileSync(file, text);
mkdirSync("backend/prisma/migrations/20270101130000_order_referral", { recursive: true });
writeFileSync("backend/prisma/migrations/20270101130000_order_referral/migration.sql", 'ALTER TABLE "Order" ADD COLUMN "referral" TEXT;\n');
console.log(`Updated ${files.size} files and wrote the migration.`);
// ==========================================
// END OF FILE: scripts/add-phases-and-promoters.mjs
// ==========================================