// ==========================================
// FILE: backend/src/utils/waitlistTemplates.ts
// PURPOSE: The email that tells a waitlisted person tickets are available again.
// ==========================================
import { appLink, button, esc, layout, para, small } from "./emailTemplates";
import type { RenderedEmail } from "./emailTemplates";

const oneLine = (text: string) => text.replace(/\s+/g, " ").trim();

export function waitlistAvailableEmail(input: {
  name: string;
  eventTitle: string;
  slug: string;
  quantity: number;
  hours: number;
}): RenderedEmail {
  const title = oneLine(input.eventTitle);
  const tickets = `${input.quantity} ${input.quantity === 1 ? "ticket" : "tickets"}`;
  const hours = `${input.hours} ${input.hours === 1 ? "hour" : "hours"}`;
  const url = appLink(`/events/${input.slug}`);

  return {
    subject: `Tickets are back: ${title}`,
    html: layout(
      "Tickets are available again",
      para(`Hi ${esc(input.name)}, ${esc(tickets)} for <strong>${esc(title)}</strong> can be bought now.`) +
        para(`You asked to be told when tickets came back. Buy within ${esc(hours)}, after that the next person in line is told.`) +
        button(url, "Get my tickets") +
        small("Tickets are first come, first served, so this is not a reservation. If you no longer want them, you can ignore this email.")
    ),
    text: `Hi ${input.name},\n\n${tickets} for ${title} can be bought now.\n\nBuy within ${hours}, after that the next person in line is told.\n${url}\n\nTickets are first come, first served, so this is not a reservation.`,
  };
}
// ==========================================
// END OF FILE: backend/src/utils/waitlistTemplates.ts
// ==========================================