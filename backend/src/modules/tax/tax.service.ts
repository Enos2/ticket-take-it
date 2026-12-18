// ==========================================
// FILE: backend/src/modules/tax/tax.service.ts
// PURPOSE: An organiser's tax settings, and a VAT report for a period with a CSV version for filing.
// ==========================================
import { Prisma } from "@prisma/client";
import { prisma } from "../../config/database";
import { ApiError } from "../../utils/ApiError";
import { nairobiDay } from "../analytics/analytics.rules";
import { MAX_REPORT_DAYS, ReportQuery, TaxSettingsInput } from "./tax.schema";
import { addDays, daysBetween, majorUnits, nairobiStart, toCsv } from "./tax.rules";

const MAX_ROWS = 5000;
const n = (value: bigint | number | null) => Number(value ?? 0);

async function sellerOf(userId: string) {
  const seller = await prisma.sellerProfile.findUnique({
    where: { userId },
    select: { id: true, businessName: true, kraPin: true, vatRegistered: true, vatRateBps: true },
  });
  if (!seller) throw ApiError.forbidden("Only organisers have tax settings");
  return seller;
}

const settingsView = (s: { businessName: string; kraPin: string | null; vatRegistered: boolean; vatRateBps: number }) => ({
  businessName: s.businessName,
  kraPin: s.kraPin,
  vatRegistered: s.vatRegistered,
  vatRatePercent: s.vatRateBps / 100,
});

export async function getSettings(userId: string) {
  return settingsView(await sellerOf(userId));
}

// Changes apply to orders placed from now on. The VAT of an order is kept when it is placed, so earlier receipts and reports do not change.
export async function saveSettings(userId: string, input: TaxSettingsInput) {
  const seller = await sellerOf(userId);
  const updated = await prisma.sellerProfile.update({
    where: { id: seller.id },
    data: {
      kraPin: input.kraPin ?? null,
      vatRegistered: input.vatRegistered,
      vatRateBps: Math.round(input.vatRatePercent * 100),
    },
    select: { id: true, businessName: true, kraPin: true, vatRegistered: true, vatRateBps: true },
  });
  return { sellerId: updated.id, settings: settingsView(updated) };
}

export interface ReportRow {
  day: string;
  reference: string;
  event: string;
  tickets: number;
  grossCents: number;
  vatCents: number;
  netCents: number;
}

// Sales and VAT for one organiser between two Nairobi days (inclusive). Defaults to the month so far.
export async function taxReport(userId: string, query: ReportQuery, now: Date = new Date()) {
  const seller = await sellerOf(userId);

  const today = nairobiDay(now);
  const to = query.to ?? today;
  const from = query.from ?? `${to.slice(0, 8)}01`;
  if (daysBetween(from, to) + 1 > MAX_REPORT_DAYS) throw ApiError.badRequest(`Choose a period of at most ${MAX_REPORT_DAYS} days`);

  const start = nairobiStart(from);
  const endExclusive = nairobiStart(addDays(to, 1));

  const [sales, refunds] = await Promise.all([
    prisma.$queryRaw<{ day: string; reference: string; event: string; currency: string; tickets: number; gross: bigint; vat: bigint }[]>(Prisma.sql`
      SELECT to_char((o."paidAt" AT TIME ZONE 'Africa/Nairobi')::date, 'YYYY-MM-DD') AS day,
             o."reference" AS reference, e."title" AS event, t."currency" AS currency,
             SUM(oi."quantity")::int AS tickets,
             SUM(oi."subtotalCents")::bigint AS gross,
             SUM(oi."vatCents")::bigint AS vat
      FROM "OrderItem" oi
      JOIN "Order" o ON o."id" = oi."orderId"
      JOIN "TicketType" t ON t."id" = oi."ticketTypeId"
      JOIN "Event" e ON e."id" = t."eventId"
      WHERE e."sellerId" = ${seller.id} AND o."status" = 'PAID' AND o."isComp" = false
        AND o."paidAt" >= ${start} AND o."paidAt" < ${endExclusive}
      GROUP BY o."id", o."reference", o."paidAt", e."title", t."currency"
      ORDER BY o."paidAt" ASC, o."reference" ASC
      LIMIT ${MAX_ROWS + 1}`),

    prisma.$queryRaw<{ currency: string; gross: bigint; vat: bigint }[]>(Prisma.sql`
      SELECT t."currency" AS currency,
             COALESCE(SUM(oi."subtotalCents"), 0)::bigint AS gross,
             COALESCE(SUM(oi."vatCents"), 0)::bigint AS vat
      FROM "OrderItem" oi
      JOIN "Order" o ON o."id" = oi."orderId"
      JOIN "TicketType" t ON t."id" = oi."ticketTypeId"
      JOIN "Event" e ON e."id" = t."eventId"
      WHERE e."sellerId" = ${seller.id} AND o."status" = 'REFUNDED' AND o."isComp" = false
        AND o."refundedAt" >= ${start} AND o."refundedAt" < ${endExclusive}
      GROUP BY t."currency"`),
  ]);

  if (sales.length > MAX_ROWS) throw ApiError.badRequest("That period has too many orders to list. Choose a shorter one");

  // Totals are kept per currency, because amounts in different currencies are never added together.
  const byCurrency = new Map<string, { orders: Set<string>; tickets: number; grossCents: number; vatCents: number }>();
  const rows: (ReportRow & { currency: string })[] = sales.map((r) => ({
    day: r.day,
    reference: r.reference,
    event: r.event,
    currency: r.currency,
    tickets: n(r.tickets),
    grossCents: n(r.gross),
    vatCents: n(r.vat),
    netCents: n(r.gross) - n(r.vat),
  }));

  for (const r of rows) {
    const total = byCurrency.get(r.currency) ?? { orders: new Set<string>(), tickets: 0, grossCents: 0, vatCents: 0 };
    total.orders.add(r.reference);
    total.tickets += r.tickets;
    total.grossCents += r.grossCents;
    total.vatCents += r.vatCents;
    byCurrency.set(r.currency, total);
  }

  const refundBy = new Map(refunds.map((r) => [r.currency, { gross: n(r.gross), vat: n(r.vat) }]));
  for (const currency of refundBy.keys()) {
    if (!byCurrency.has(currency)) byCurrency.set(currency, { orders: new Set(), tickets: 0, grossCents: 0, vatCents: 0 });
  }

  return {
    period: { from, to },
    settings: settingsView(seller),
    currencies: [...byCurrency.entries()].map(([currency, t]) => ({
      currency,
      orders: t.orders.size,
      tickets: t.tickets,
      grossCents: t.grossCents,
      vatCents: t.vatCents,
      netCents: t.grossCents - t.vatCents,
      refundedGrossCents: refundBy.get(currency)?.gross ?? 0,
      refundedVatCents: refundBy.get(currency)?.vat ?? 0,
    })),
    rows,
  };
}

export type TaxReport = Awaited<ReturnType<typeof taxReport>>;

// The same report as a spreadsheet file. A row per paid order, then the totals per currency.
export function reportToCsv(report: TaxReport): string {
  const head = ["Date", "Order", "Event", "Currency", "Tickets", "Gross (VAT inclusive)", "VAT", "Net of VAT"];
  const body = report.rows.map((r) => [r.day, r.reference, r.event, r.currency, r.tickets, majorUnits(r.grossCents), majorUnits(r.vatCents), majorUnits(r.netCents)]);

  const totals = report.currencies.flatMap((c) => [
    [],
    [`Totals ${c.currency}`, `${c.orders} orders`, "", c.currency, c.tickets, majorUnits(c.grossCents), majorUnits(c.vatCents), majorUnits(c.netCents)],
    ...(c.refundedGrossCents > 0
      ? [[`Refunded ${c.currency} (not in the totals above)`, "", "", c.currency, "", majorUnits(c.refundedGrossCents), majorUnits(c.refundedVatCents), ""]]
      : []),
  ]);

  const info = [
    ["Business", report.settings.businessName],
    ["KRA PIN", report.settings.kraPin ?? ""],
    ["Period", `${report.period.from} to ${report.period.to}`],
    [],
  ];

  return toCsv([...info, head, ...body, ...totals]);
}
// ==========================================
// END OF FILE: backend/src/modules/tax/tax.service.ts
// ==========================================