
/*
 * PROJECT: Ticket Take It
 * PATH: frontend/src/components/HomeSearch.tsx
 * STATUS: CINEMATIC 3.0 — HOMEPAGE SEARCH
 * PURPOSE: Provide prominent event search and quick discovery filters.
 * DETAILED EXPLANATION:
 * - Preserves search navigation and URL query encoding.
 * - Preserves Nairobi weekend date calculation.
 * - Preserves free-event and category navigation.
 * - Uses the existing dark SearchInput styling correctly.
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
  "group inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/25 px-3.5 py-2 text-xs font-bold text-white/75 backdrop-blur-sm transition-all duration-200 hover:border-brand/60 hover:bg-brand/10 hover:text-white";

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
    <div className="mt-8 w-full max-w-2xl">
      <form
        onSubmit={onSubmit}
        role="search"
        className="flex flex-col gap-2 rounded-2xl border border-white/20 bg-panel p-2 shadow-2xl shadow-black/30 sm:flex-row sm:items-center"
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

      <div className="mt-5">
        <p className="mb-3 text-[10px] font-black tracking-[0.2em] text-white/55 uppercase">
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
            <ArrowRight className="size-3 opacity-60 transition-all group-hover:translate-x-0.5 group-hover:opacity-100" aria-hidden="true" />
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
                <ArrowRight className="size-3 opacity-50 transition-all group-hover:translate-x-0.5 group-hover:opacity-100" aria-hidden="true" />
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
