// ==========================================
// FILE: frontend/src/lib/messages.ts
// PURPOSE: Types for messages an organiser sends to the ticket holders of an event.
// ==========================================

export interface SentMessage {
  id: string;
  subject: string;
  body: string;
  recipientCount: number;
  createdAt: string;
}

export interface MessageHistory {
  items: SentMessage[];
  left: number; // how many more can be sent in the next 24 hours
  perDay: number;
}

export interface MessageAudience {
  count: number; // people who hold a ticket
}

export interface SendMessagePayload {
  subject: string;
  body: string;
  testOnly: boolean;
}

export type SendMessageResult = { test: true; delivered: boolean } | ({ test: false } & SentMessage);

export const MAX_BODY = 2000;
export const MAX_SUBJECT = 120;
// ==========================================
// END OF FILE: frontend/src/lib/messages.ts
// ==========================================