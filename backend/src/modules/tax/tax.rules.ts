// ==========================================
// FILE: backend/src/modules/tax/tax.rules.ts
// PURPOSE: Pure VAT and CSV helpers: the VAT inside a price, KRA PIN checks, and safe CSV output.
// ==========================================

// Ticket prices include VAT. 16% VAT inside a price of 116.00 is 16.00.
export function vatInside(grossCents: number, rateBps: number): number {
  if (rateBps <= 0 || grossCents <= 0) return 0;
  return Math.round((grossCents * rateBps) / (10_000 + rateBps));
}

// A KRA PIN is a letter, nine digits and a letter, for example P051234567Z.
const KRA_PIN = /^[A-Z]\d{9}[A-Z]$/;

export const normalisePin = (pin: string): string => pin.replace(/\s+/g, "").toUpperCase();
export const isValidPin = (pin: string): boolean => KRA_PIN.test(normalisePin(pin));

// 12345 becomes "123.45". No thousands separator, so spreadsheets read it as a number.
export function majorUnits(cents: number): string {
  const sign = cents < 0 ? "-" : "";
  const abs = Math.abs(cents);
  return `${sign}${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, "0")}`;
}

// One CSV cell. Text that a spreadsheet would run as a formula (starting with = + - @) is made harmless,
// and quotes, commas and line breaks are escaped.
export function csvCell(value: string | number): string {
  let text = String(value);
  if (typeof value === "string" && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export const toCsv = (rows: (string | number)[][]): string => rows.map((row) => row.map(csvCell).join(",")).join("\r\n") + "\r\n";

// ---- dates (Nairobi has no daylight saving: always UTC+3) ----

export const isDay = (text: string): boolean => /^\d{4}-\d{2}-\d{2}$/.test(text) && !Number.isNaN(Date.parse(`${text}T00:00:00Z`));

// The moment a Nairobi day starts, as a Date.
export const nairobiStart = (day: string): Date => new Date(`${day}T00:00:00+03:00`);

export function addDays(day: string, amount: number): string {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + amount);
  return d.toISOString().slice(0, 10);
}

export const daysBetween = (from: string, to: string): number =>
  Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
// ==========================================
// END OF FILE: backend/src/modules/tax/tax.rules.ts
// ==========================================