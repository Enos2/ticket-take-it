// ==========================================
// FILE: frontend/src/lib/reviews.ts
// PURPOSE: Types for event reviews.
// ==========================================

export interface RatingSummary {
  average: number | null;
  count: number;
  distribution: Record<"1" | "2" | "3" | "4" | "5", number>;
}

export interface Review {
  id: string;
  rating: number;
  comment: string | null;
  author: string; // a first name and a last initial
  createdAt: string;
  edited: boolean;
}

export interface ReviewPage {
  summary: RatingSummary;
  items: Review[];
  total: number;
  page: number;
  limit: number;
}

// Whether the signed-in person may review, and the review they wrote.
export interface MyReview {
  canReview: boolean;
  review: { id: string; rating: number; comment: string | null; hidden: boolean; createdAt: string } | null;
}

export interface SaveReviewPayload {
  rating: number;
  comment?: string;
}
// ==========================================
// END OF FILE: frontend/src/lib/reviews.ts
// ==========================================