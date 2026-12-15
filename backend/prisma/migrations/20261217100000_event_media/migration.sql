-- ==========================================
-- FILE: backend/prisma/migrations/20261217100000_event_media/migration.sql
-- PURPOSE: Photo and video gallery for events.
-- ==========================================

-- CreateEnum
CREATE TYPE "MediaKind" AS ENUM ('IMAGE', 'VIDEO');

-- CreateTable
CREATE TABLE "EventMedia" (
    "id" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "kind" "MediaKind" NOT NULL,
    "url" TEXT NOT NULL,
    "videoProvider" TEXT,
    "videoId" TEXT,
    "caption" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EventMedia_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "EventMedia_eventId_sortOrder_idx" ON "EventMedia"("eventId", "sortOrder");

-- AddForeignKey
ALTER TABLE "EventMedia" ADD CONSTRAINT "EventMedia_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Safety nets: a video always names its provider and id, and a photo never does.
ALTER TABLE "EventMedia" ADD CONSTRAINT "EventMedia_video_check" CHECK (
  ("kind" = 'VIDEO' AND "videoProvider" IN ('youtube', 'vimeo') AND "videoId" IS NOT NULL)
  OR ("kind" = 'IMAGE' AND "videoProvider" IS NULL AND "videoId" IS NULL)
);
-- ==========================================
-- END OF FILE: backend/prisma/migrations/20261217100000_event_media/migration.sql
-- ==========================================