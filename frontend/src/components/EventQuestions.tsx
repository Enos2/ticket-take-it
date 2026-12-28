// ==========================================
// FILE: frontend/src/components/EventQuestions.tsx
// PURPOSE: Lets buyers ask the organiser a question from the event page.
// ==========================================
import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api";
import type { EventSummary } from "../lib/types";
import ContactOrganizer from "./ContactOrganizer";

export default function EventQuestions({ slug }: { slug: string }) {
  // Same key as the event page, so this reuses what it already loaded.
  const { data } = useQuery({
    queryKey: ["event", slug],
    queryFn: () => api.get<EventSummary>(`/events/${slug}`),
  });

  if (!data?.seller) return null;

  return (
    <div className="mx-auto mt-12 w-full max-w-6xl px-4 sm:px-6">
      <div className="max-w-2xl">
        <ContactOrganizer key={data.seller.id} sellerId={data.seller.id} name={data.seller.businessName} />
      </div>
    </div>
  );
}
// ==========================================
// END OF FILE: frontend/src/components/EventQuestions.tsx
// ==========================================