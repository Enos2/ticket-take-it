// ==========================================
// FILE: frontend/src/lib/adminReviews.ts
// PURPOSE: Types for the admin's list of all reviews.
// ==========================================

export interface AdminReview {
  id: string;
  rating: number;
  comment: string | null;
  hidden: boolean;
  createdAt: string;
  event: { id: string; title: string; slug: string };
  user: { fullName: string; email: string };
}
// ==========================================
// END OF FILE: frontend/src/lib/adminReviews.ts
// ==========================================