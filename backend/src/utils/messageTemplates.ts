// ==========================================
// FILE: backend/src/utils/messageTemplates.ts
// PURPOSE: The email an organiser's message to ticket holders is sent as. The organiser's text is always shown as plain text, never as HTML or links.
// ==========================================
import { appLink, button, esc, layout, para, small } from "./emailTemplates";
import type { RenderedEmail } from "./emailTemplates";

const oneLine = (text: string) => text.replace(/\s+/g, " ").trim();

// Keeps the organiser's line breaks, and nothing else. Links are not made clickable, so a message cannot be used for phishing.
const withBreaks = (text: string) => esc(text).replace(/\r?\n/g, "<br/>");

export function organizerMessageEmail(input: {
  name: string;
  eventTitle: string;
  organizerName: string;
  organizerEmail: string;
  subject: string;
  body: string;
  test?: boolean;
}): RenderedEmail {
  const title = oneLine(input.eventTitle);
  const subject = `${input.test ? "[Test] " : ""}${oneLine(input.subject)}`;
  const url = appLink("/account/tickets");
  const footer = `You are getting this because you hold a ticket to ${title}. It was sent by the organiser, ${oneLine(input.organizerName)}, through Ticket Take It. Questions? Write to ${oneLine(input.organizerEmail)}.`;

  return {
    subject,
    html: layout(
      title,
      para(`Hi ${esc(input.name)},`) + para(withBreaks(input.body)) + button(url, "Open my tickets") + small(esc(footer))
    ),
    text: `Hi ${input.name},\n\n${input.body}\n\nYour tickets: ${url}\n\n${footer}`,
  };
}
// ==========================================
// END OF FILE: backend/src/utils/messageTemplates.ts
// ==========================================