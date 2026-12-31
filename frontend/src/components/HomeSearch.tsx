/*
PROJECT: Ticket Take It
PATH: frontend/src/components/HomeSearch.tsx
STATUS: Cinematic 2.0 — Homepage search component
PURPOSE: Give visitors a clear way to search events and navigate to useful
event discovery filters directly from the homepage.
DETAILED EXPLANATION:
Preserves the existing search navigation, weekend date calculation using
Nairobi time, free-event filter and category links. Updates the presentation
to match the midnight and electric coral design system.
*/

import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, CalendarDays, Search, Ticket } from "lucide-react";
import { CATEGORY_OPTIONS } from "../lib/categories";
import Button from "./ui/Button";
import SearchInput from "./ui/SearchInput";

const DAY_MS = 24 * 60 * 60 * 1000;

const chip =
  "inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.035] px-3.5 py-2 text-xs font-semibold text-muted transition-all duration-200 hover:border-brand/50 hover:bg-brand/10 hover:text-fg";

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
        className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-panel/90 p-2 shadow-2xl shadow-black/20 backdrop-blur-xl sm:flex-row sm:items-end"
      >
        <div className="min-w-0 flex-1 px-2 pt-1">
          <SearchInput
            label="Find your next experience"
            value={text}
            onChange={setText}
            placeholder="Search artists, events or places"
          />
        </div>
        <Button type="submit" className="w-full shrink-0 sm:w-auto">
          <span className="inline-flex items-center gap-2">
            <Search className="size-4" aria-hidden="true" />
            Search events
          </span>
        </Button>
      </form>

      <div className="mt-5">
        <p className="mb-3 text-[10px] font-bold tracking-[0.18em] text-muted uppercase">
          Start exploring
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

          {CATEGORY_OPTIONS.filter(
            (category) => category.value !== "OTHER",
          ).map((category) => (
            <Link
              key={category.value}
              to={`/events?category=${category.value}`}
              className={chip}
            >
              {category.label}
              <ArrowRight
                className="size-3 opacity-0 transition-opacity group-hover:opacity-100"
                aria-hidden="true"
              />
            </Link>
          ))}
        </nav>
      </div>
    </div>
  );
}

/* End of file */