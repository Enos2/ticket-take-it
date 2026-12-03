// ==========================================
// FILE: backend/src/utils/refundTemplates.ts
// PURPOSE: Emails for refund requests.
// ==========================================
import { appLink, button, esc, layout, para, small } from "./emailTemplates";
import type { RenderedEmail } from "./emailTemplates";

const oneLine = (text: string) => text.replace(/\s+/g, " ").trim();

// To the organiser: a buyer asked for a refund.
export function refundRequestedEmail(input: { eventTitle: string; buyerName: string; reference: string; reason: string; eventId: string }): RenderedEmail {
  const title = oneLine(input.eventTitle);
  const url = appLink(`/seller/events/${input.eventId}/refunds`);

  return {
    subject: `Refund request for ${title}`,
    html: layout(
      "A buyer asked for a refund",
      para(`<strong>${esc(oneLine(input.buyerName))}</strong> asked for a refund of order <strong>${esc(input.reference)}</strong> for <strong>${esc(title)}</strong>.`) +
        para(`Their reason: "${esc(oneLine(input.reason))}"`) +
        button(url, "Review the request") +
        small("If you approve, the money goes back to the buyer automatically and their tickets stop working. If you decline, they are told.")
    ),
    text: `${oneLine(input.buyerName)} asked for a refund of order ${input.reference} for ${title}.\n\nTheir reason: "${oneLine(input.reason)}"\n\nReview the request: ${url}\n\nIf you approve, the money goes back to the buyer automatically and their tickets stop working. If you decline, they are told.`,
  };
}

// To the buyer: the organiser said no.
export function refundDeclinedEmail(input: { name: string; eventTitle: string; reference: string; note: string | null }): RenderedEmail {
  const title = oneLine(input.eventTitle);
  const url = appLink("/account/orders");
  const note = input.note ? oneLine(input.note) : "";

  return {
    subject: `Your refund request for ${title}`,
    html: layout(
      "Your refund request was declined",
      para(`Hi ${esc(oneLine(input.name))}, the organiser of <strong>${esc(title)}</strong> did not approve the refund of order <strong>${esc(input.reference)}</strong>.`) +
        (note ? para(`Their note: "${esc(note)}"`) : "") +
        para("Your tickets are still valid.") +
        button(url, "See my orders")
    ),
    text: `Hi ${oneLine(input.name)},\n\nThe organiser of ${title} did not approve the refund of order ${input.reference}.\n${note ? `\nTheir note: "${note}"\n` : ""}\nYour tickets are still valid.\n\nSee your orders: ${url}`,
  };
}
// ==========================================
// END OF FILE: backend/src/utils/refundTemplates.ts
// ==========================================