// ==========================================
// FILE: frontend/src/lib/analytics.ts
// PURPOSE: Types for an event's sales analytics.
// ==========================================

export interface SalesDay {
  day: string; // YYYY-MM-DD in Nairobi time
  tickets: number;
  revenueCents: number;
  orders: number;
}

export interface SalesTicketType {
  id: string;
  name: string;
  tier: string;
  currency: string;
  priceCents: number;
  quantity: number; // how many exist
  tickets: number; // how many were sold
  revenueCents: number;
}

export interface SalesPromo {
  code: string;
  orders: number;
  discountCents: number;
}

export interface EventSales {
  currency: string;
  otherCurrencies: string[]; // revenue in these is left out of the totals
  summary: {
    ticketsSold: number;
    revenueCents: number;
    orders: number;
    averageOrderCents: number;
    discountCents: number;
    refundedCents: number;
    refundedTickets: number;
    compsIssued: number;
    checkedIn: number;
    capacity: number;
    sellThroughPercent: number;
    waiting: number;
    rating: { average: number | null; count: number } | null;
  };
  byDay: SalesDay[];
  byTicketType: SalesTicketType[];
  promos: SalesPromo[];
}

// "18 Dec" from "2026-12-18". Read as UTC so the day never shifts with the viewer's time zone.
export function shortDay(day: string): string {
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${day}T00:00:00Z`));
}
// ==========================================
// END OF FILE: frontend/src/lib/analytics.ts
// ==========================================