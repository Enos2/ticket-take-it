
/*
 * PROJECT: Ticket Take It
 * PATH: frontend/src/components/HomeSearch.tsx
 * STATUS: RESTORED — PURE CONTRAST HOMEPAGE SEARCH
 * PURPOSE: Provide the homepage event search and quick discovery links.
 * DETAILED EXPLANATION:
 * - Restores HomeSearch as an independent search component.
 * - Does not require an event prop.
 * - Preserves event search navigation.
 * - Preserves weekend, free event and category shortcuts.
 * - Uses the approved black, white and electric orange identity.
 */

import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  CalendarDays,
  Search,
  Ticket,
} from "lucide-react";

import { CATEGORY_OPTIONS } from "../lib/categories";
import Button from "./ui/Button";
import SearchInput from "./ui/SearchInput";

const DAY_MS = 24 * 60 * 60 * 1000;

const chip =
  "inline-flex items-center gap-2 border border-white/35 bg-black px-3 py-2 text-xs font-bold text-white transition-colors duration-200 hover:border-brand hover:text-brand";

function weekendLink(): string {
  const now = new Date(Date.now() + 3 * 60 * 60 * 1000);
  const day = now.getUTCDay();

  const date = (daysAhead: number) =>
    new Date(now.getTime() + daysAhead * DAY_MS)
      .toISOString()
      .slice(0, 10);

  const from = day === 0 ? 0 : 6 - day;
  const to = day === 0 ? 0 : 7 - day;

  return `/events?from=${date(from)}&to=${date(to)}`;
}

export default function HomeSearch() {
  const navigate = useNavigate();
  const [text, setText] = useState("");

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const query = text.trim();

    navigate(
      query ? `/events?q=${encodeURIComponent(query)}` : "/events",
    );
  }

  return (
    <div className="mt-7 w-full max-w-2xl">
      <form
        onSubmit={onSubmit}
        role="search"
        className="flex flex-col gap-2 border border-white/40 bg-black p-2 sm:flex-row sm:items-center"
      >
        <div className="min-w-0 flex-1 px-2">
          <SearchInput
            label="Find your next experience"
            value={text}
            onChange={setText}
            placeholder="Search events, artists or locations"
          />
        </div>

        <Button
          type="submit"
          size="lg"
          className="min-h-12 w-full shrink-0 justify-center sm:w-auto"
        >
          <span className="inline-flex items-center gap-2">
            <Search className="size-4" aria-hidden="true" />
            Find events
          </span>
        </Button>
      </form>

      <div className="mt-4">
        <p className="mb-3 text-[10px] font-black tracking-[0.18em] text-white/65 uppercase">
          Explore by interest
        </p>

        <nav
          aria-label="Quick event filters"
          className="flex flex-wrap gap-2"
        >
          <Link to={weekendLink()} className={chip}>
            <CalendarDays className="size-3.5 text-brand" aria-hidden="true" />
            This weekend
          </Link>

          <Link to="/events?free=1" className={chip}>
            <Ticket className="size-3.5 text-brand" aria-hidden="true" />
            Free events
          </Link>

          <Link to="/events" className={chip}>
            All events
            <ArrowRight className="size-3" aria-hidden="true" />
          </Link>

          {CATEGORY_OPTIONS.filter(
            (category) => category.value !== "OTHER",
          )
            .slice(0, 4)
            .map((category) => (
              <Link
                key={category.value}
                to={`/events?category=${category.value}`}
                className={chip}
              >
                {category.label}
              </Link>
            ))}
        </nav>
      </div>
    </div>
  );
}

/*
 * END OF FILE: frontend/src/components/HomeSearch.tsx
 */
