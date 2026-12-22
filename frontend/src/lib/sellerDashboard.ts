// ==========================================
// FILE: frontend/src/lib/sellerDashboard.ts
// PURPOSE: Types for the organiser's overview.
// ==========================================

export interface Trend {
  direction: "up" | "down" | "same" | "new"; // "new" means there was nothing last week to compare with
  percent: number | null;
}

export interface Figure {
  value: number;
  trend: Trend;
}

export interface NamedCount {
  id: string;
  title: string;
  count: number;
}

export interface UpcomingEvent {
  id: string;
  title: string;
  startsAt: string;
  venue: string;
  city: string;
  status: "PUBLISHED" | "SOLD_OUT";
  capacity: number;
  taken: number; // tickets sold or held
}

export interface SellerDashboardData {
  currency: string;
  week: { tickets: Figure; revenueCents: Figure; orders: Figure };
  activeEvents: number;
  upcoming: UpcomingEvent[];
  attention: {
    refunds: { total: number; events: NamedCount[] };
    waitlist: { total: number; events: NamedCount[] };
    needsChanges: { id: string; title: string; status: "REJECTED" | "TAKEN_DOWN" }[];
    emptyDrafts: { id: string; title: string }[];
  };
}

// Words for how this week compares with last week.
export function trendText(trend: Trend): string {
  switch (trend.direction) {
    case "up":
      return `Up ${trend.percent}% on last week`;
    case "down":
      return `Down ${trend.percent}% on last week`;
    case "new":
      return "Nothing the week before";
    default:
      return "Same as last week";
  }
}
// ==========================================
// END OF FILE: frontend/src/lib/sellerDashboard.ts
// ==========================================