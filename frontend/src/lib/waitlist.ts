// ==========================================
// FILE: frontend/src/lib/waitlist.ts
// PURPOSE: Types for the waitlist of a sold-out event.
// ==========================================

export type WaitlistStatus = "WAITING" | "NOTIFIED" | "PURCHASED" | "CANCELLED" | "EXPIRED";

// A buyer's own place in line.
export interface MyWaitlistEntry {
  id: string;
  quantity: number;
  status: WaitlistStatus;
  notifiedAt: string | null;
  expiresAt: string | null;
  position: number | null; // only while WAITING
}

// What an organiser sees. Names only, never contact details.
export interface WaitlistOverview {
  people: number;
  tickets: number;
  entries: {
    id: string;
    name: string;
    quantity: number;
    status: WaitlistStatus;
    joinedAt: string;
    notifiedAt: string | null;
  }[];
}
// ==========================================
// END OF FILE: frontend/src/lib/waitlist.ts
// ==========================================