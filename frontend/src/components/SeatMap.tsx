
/*
 * PROJECT: Ticket Take It
 * PATH: frontend/src/components/SeatMap.tsx
 * STATUS: PURE-CONTRAST REDESIGN
 * PURPOSE: Displays event seating sections, rows and selectable seats.
 * DETAILED EXPLANATION:
 * Preserves generic seat-state handling, accessibility labels, selection
 * callbacks and section pricing. Applies the approved orange selection
 * treatment and high-contrast state indicators.
 */

import { cx } from "../lib/cx";
import { TIER_LABEL } from "../lib/events";
import { formatMoney } from "../lib/format";
import type { MapSeat, MapSection } from "../lib/seating";

const SEAT_STYLE: Record<string, string> = {
  available: "border-white/25 bg-white/5 text-white hover:border-[#FF5A1F] hover:bg-[#FF5A1F]/10",
  selected: "border-[#FF5A1F] bg-[#FF5A1F] text-black shadow-none",
  held: "cursor-not-allowed border-white/10 bg-white/5 text-white/25 opacity-60",
  taken: "cursor-not-allowed border-white/10 bg-white/5 text-white/20",
  sold: "cursor-not-allowed border-white/10 bg-white/5 text-white/20",
  blocked: "border-[#FF5A1F]/50 bg-[#FF5A1F]/10 text-[#FF5A1F]",
  given: "cursor-not-allowed border-white/30 bg-white/10 text-white/55",
};

const SEAT_NAME: Record<string, string> = {
  available: "available",
  selected: "selected",
  held: "held by another buyer",
  taken: "taken",
  sold: "sold",
  blocked: "kept for guests",
  given: "given to a guest",
};

const LEGEND_LABEL: Record<string, string> = {
  available: "Available",
  selected: "Your selection",
  held: "Temporarily held",
  taken: "Taken",
  sold: "Sold",
  blocked: "Reserved",
  given: "Allocated",
};

export function SeatLegend({ states }: { states: string[] }) {
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-3 text-xs text-white/60" aria-label="Seat availability legend">
      {states.map((state) => (
        <li key={state} className="flex items-center gap-2">
          <span
            className={cx(
              "size-4 rounded-sm border",
              SEAT_STYLE[state] ?? "border-white/15 bg-white/5 text-white/40"
            )}
            aria-hidden="true"
          />
          {LEGEND_LABEL[state] ?? state}
        </li>
      ))}
    </ul>
  );
}

interface SeatMapProps<S extends string> {
  sections: MapSection<S>[];
  selected: ReadonlySet<string>;
  isSelectable: (state: S) => boolean;
  onToggle: (seat: MapSeat<S>, section: MapSection<S>) => void;
}

export default function SeatMap<S extends string>({
  sections,
  selected,
  isSelectable,
  onToggle,
}: SeatMapProps<S>) {
  return (
    <div className="space-y-9">
      <div className="mx-auto max-w-md">
        <div className="rounded-t-[50%] border-t-2 border-[#FF5A1F] pt-3 text-center">
          <span className="text-[10px] font-bold uppercase tracking-[0.3em] text-white/45">
            Stage / front
          </span>
        </div>
      </div>

      {sections.map((section) => (
        <section key={section.id} aria-label={section.name}>
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2 border-b border-white/10 pb-3">
            <div>
              <h4 className="font-bold text-white">{section.name}</h4>
              <p className="mt-1 text-xs text-white/40">
                {section.ticketType.name} · {TIER_LABEL[section.ticketType.tier]}
              </p>
            </div>
            <p className="text-sm font-bold text-[#FF5A1F]">
              {formatMoney(section.ticketType.priceCents, section.ticketType.currency)}
            </p>
          </div>

          <div className="overflow-x-auto pb-3">
            <div className="inline-flex min-w-full flex-col gap-2">
              {section.rows.map((row) => (
                <div key={row.row} className="flex items-center gap-2">
                  <span className="w-7 shrink-0 text-right text-[11px] font-bold text-white/35">
                    {row.row}
                  </span>

                  <div className="flex gap-1.5">
                    {row.seats.map((seat) => {
                      const isSelected = selected.has(seat.id);
                      const clickable = isSelected || isSelectable(seat.state);
                      const stateName = SEAT_NAME[isSelected ? "selected" : seat.state];

                      return (
                        <button
                          key={seat.id}
                          type="button"
                          disabled={!clickable}
                          onClick={() => onToggle(seat, section)}
                          aria-pressed={isSelected}
                          aria-label={`${section.name}, row ${row.row}, seat ${seat.number}, ${stateName}`}
                          className={cx(
                            "size-8 shrink-0 rounded-md border text-[11px] font-bold transition-colors duration-150",
                            "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF5A1F]",
                            SEAT_STYLE[isSelected ? "selected" : seat.state] ?? "border-white/10 bg-white/5 text-white/30"
                          )}
                        >
                          {seat.number}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      ))}
    </div>
  );
}

/* END OF FILE: frontend/src/components/SeatMap.tsx */
