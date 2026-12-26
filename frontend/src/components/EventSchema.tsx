// ==========================================
// FILE: frontend/src/components/EventSchema.tsx
// PURPOSE: Describes the event to search engines (schema.org), so it can show with its date and venue.
// ==========================================
import type { EventSummary } from "../lib/types";

export default function EventSchema({ event }: { event: EventSummary }) {
  const url = `${window.location.origin}/events/${event.slug}`;
  const data = {
    "@context": "https://schema.org",
    "@type": "Event",
    name: event.title,
    description: event.description,
    startDate: event.startsAt,
    endDate: event.endsAt,
    url,
    image: event.bannerUrl ?? undefined,
    location: {
      "@type": "Place",
      name: event.venue,
      address: { "@type": "PostalAddress", addressLocality: event.city, addressCountry: event.country },
    },
    organizer: event.seller ? { "@type": "Organization", name: event.seller.businessName } : undefined,
    offers: event.ticketTypes
      .filter((t) => t.isActive)
      .map((t) => ({ "@type": "Offer", name: t.name, price: (t.priceCents / 100).toFixed(2), priceCurrency: t.currency, url })),
  };

  // "<" is escaped so that text typed by an organiser can never close the script tag.
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}
// ==========================================
// END OF FILE: frontend/src/components/EventSchema.tsx
// ==========================================