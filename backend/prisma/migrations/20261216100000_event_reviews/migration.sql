-- ==========================================
-- FILE: backend/prisma/migrations/20261216100000_event_reviews/migration.sql
-- PURPOSE: Ratings and comments from people who attended an event.
-- ==========================================

-- CreateTable
CREATE TABLE "EventReview" (
    "id" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "rating" INTEGER NOT NULL,
    "comment" TEXT,
    "hidden" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EventReview_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "EventReview_eventId_userId_key" ON "EventReview"("eventId", "userId");

-- CreateIndex
CREATE INDEX "EventReview_eventId_hidden_createdAt_idx" ON "EventReview"("eventId", "hidden", "createdAt");

-- AddForeignKey
ALTER TABLE "EventReview" ADD CONSTRAINT "EventReview_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EventReview" ADD CONSTRAINT "EventReview_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Safety nets: a rating from 1 to 5, and a comment of a sensible length.
ALTER TABLE "EventReview" ADD CONSTRAINT "EventReview_rating_check" CHECK ("rating" BETWEEN 1 AND 5);
ALTER TABLE "EventReview" ADD CONSTRAINT "EventReview_comment_check" CHECK ("comment" IS NULL OR char_length("comment") <= 1000);
-- ==========================================
-- END OF FILE: backend/prisma/migrations/20261216100000_event_reviews/migration.sql
-- ==========================================