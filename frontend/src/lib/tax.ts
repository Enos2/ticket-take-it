// ==========================================
// FILE: frontend/src/lib/tax.ts
// PURPOSE: Types and small helpers for an organiser's VAT settings and VAT report.
// ==========================================

export interface TaxSettings {
  businessName: string;
  kraPin: string | null;
  vatRegistered: boolean;
  vatRatePercent: number;
}

export interface TaxSettingsPayload {
  kraPin: string | null;
  vatRegistered: boolean;
  vatRatePercent: number;
}

export interface TaxCurrencyTotals {
  currency: string;
  orders: number;
  tickets: number;
  grossCents: number; // what buyers paid, VAT included
  vatCents: number;
  netCents: number; // gross less VAT
  refundedGrossCents: number; // refunded in this period, and not in the totals above
  refundedVatCents: number;
}

export interface TaxRow {
  day: string; // YYYY-MM-DD in Nairobi time
  reference: string;
  event: string;
  currency: string;
  tickets: number;
  grossCents: number;
  vatCents: number;
  netCents: number;
}

export interface TaxReport {
  period: { from: string; to: string };
  settings: TaxSettings;
  currencies: TaxCurrencyTotals[];
  rows: TaxRow[];
}

// A KRA PIN is a letter, nine digits and a letter, for example P051234567Z.
export const isValidPin = (pin: string): boolean => /^[A-Z]\d{9}[A-Z]$/.test(pin.replace(/\s+/g, "").toUpperCase());

// Today's date in Nairobi as YYYY-MM-DD.
export const nairobiToday = (): string => new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Nairobi" }).format(new Date());

// The first day of the month that `day` is in.
export const startOfMonth = (day: string): string => `${day.slice(0, 8)}01`;
// ==========================================
// END OF FILE: frontend/src/lib/tax.ts
// ==========================================