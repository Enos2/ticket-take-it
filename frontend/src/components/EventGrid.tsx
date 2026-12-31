/*
PROJECT: Ticket Take It
PATH: frontend/src/components/EventGrid.tsx
STATUS: Cinematic 2.0 — Event results grid
PURPOSE: Provide a consistent responsive event grid for homepage sections
and event discovery results.
DETAILED EXPLANATION:
Preserves the shared EventCard, loading, error, retry and empty states.
Updates the responsive grid and skeleton cards to match the new visual
identity without changing how event data is loaded.
*/

import { CalendarX2 } from "lucide-react";
import { errorMessage } from "../lib/api";
import type { EventSummary } from "../lib/types";
import EventCard from "./EventCard";
import Alert from "./ui/Alert";
import Button from "./ui/Button";
import EmptyState from "./ui/EmptyState";

const gridClass = "grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4";

function SkeletonCard() {
  return (
    <div className="animate-pulse overflow-hidden rounded-2xl border border-line bg-panel">
      <div className="aspect-16/10 bg-panel-2" />

      <div className="flex gap-4 p-5">
        <div className="h-12 w-12 shrink-0 rounded-xl bg-panel-2" />

        <div className="min-w-0 flex-1 space-y-3">
          <div className="h-3 w-1/3 rounded-full bg-panel-2" />
          <div className="h-5 w-4/5 rounded bg-panel-2" />
          <div className="h-4 w-2/3 rounded bg-panel-2" />
          <div className="h-4 w-3/4 rounded bg-panel-2" />
        </div>
      </div>

      <div className="mx-5 border-t border-line py-4">
        <div className="h-3 w-1/3 rounded bg-panel-2" />
      </div>
    </div>
  );
}

interface EventGridProps {
  events: EventSummary[];
  loading: boolean;
  error: unknown;
  onRetry: () => void;
  skeletons?: number;
}

export default function EventGrid({
  events,
  loading,
  error,
  onRetry,
  skeletons = 6,
}: EventGridProps) {
  if (loading) {
    return (
      <div className={gridClass} aria-label="Loading events" aria-busy="true">
        {Array.from({ length: skeletons }, (_, index) => (
          <SkeletonCard key={index} />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-line bg-panel p-6">
        <Alert>{errorMessage(error)}</Alert>
        <div className="mt-4">
          <Button variant="secondary" onClick={onRetry}>
            Try again
          </Button>
        </div>
      </div>
    );
  }

  if (events.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-line bg-panel/40 px-5 py-12">
        <EmptyState
          icon={<CalendarX2 className="size-6" aria-hidden="true" />}
          title="No upcoming events yet"
          text="New experiences are added all the time. Check back soon."
        />
      </div>
    );
  }

  return (
    <div className={gridClass}>
      {events.map((event) => (
        <EventCard key={event.id} event={event} />
      ))}
    </div>
  );
}

/* End of file */