-- ==========================================
-- FILE: backend/prisma/migrations/20261220100000_event_messages/migration.sql
-- PURPOSE: A record of the messages organisers send to the ticket holders of an event.
-- ==========================================

-- CreateTable
CREATE TABLE "EventMessage" (
    "id" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "sentById" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "recipientCount" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EventMessage_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "EventMessage_eventId_createdAt_idx" ON "EventMessage"("eventId", "createdAt");

-- AddForeignKey
ALTER TABLE "EventMessage" ADD CONSTRAINT "EventMessage_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Safety nets: a message has a reasonable length and at least one recipient.
ALTER TABLE "EventMessage" ADD CONSTRAINT "EventMessage_length_check" CHECK (char_length("subject") BETWEEN 1 AND 200 AND char_length("body") BETWEEN 1 AND 5000);
ALTER TABLE "EventMessage" ADD CONSTRAINT "EventMessage_recipients_check" CHECK ("recipientCount" >= 1);
-- ==========================================
-- END OF FILE: backend/prisma/migrations/20261220100000_event_messages/migration.sql
-- ==========================================