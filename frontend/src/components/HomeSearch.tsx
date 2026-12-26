// ==========================================
// FILE: frontend/src/components/HomeSearch.tsx
// PURPOSE: Search, quick filters and categories for the home page.
// ==========================================
import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { CATEGORY_OPTIONS } from "../lib/categories";
import Button from "./ui/Button";
import SearchInput from "./ui/SearchInput";

const DAY_MS = 24 * 60 * 60 * 1000;
const chip = "rounded-full border border-line bg-panel px-4 py-1.5 text-sm text-muted transition-colors hover:border-gold hover:text-fg";

// The coming Saturday and Sunday in Nairobi. On a Sunday, just today.
function weekendLink(): string {
  const now = new Date(Date.now() + 3 * 60 * 60 * 1000); // Nairobi is UTC+3
  const day = now.getUTCDay();
  const date = (daysAhead: number) => new Date(now.getTime() + daysAhead * DAY_MS).toISOString().slice(0, 10);
  const from = day === 0 ? 0 : 6 - day;
  const to = day === 0 ? 0 : 7 - day;
  return `/events?from=${date(from)}&to=${date(to)}`;
}

export default function HomeSearch() {
  const navigate = useNavigate();
  const [text, setText] = useState("");

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const q = text.trim();
    navigate(q ? `/events?q=${encodeURIComponent(q)}` : "/events");
  }

  return (
    <div className="mt-8">
      <form onSubmit={onSubmit} className="flex max-w-xl flex-wrap items-end gap-3">
        <div className="min-w-52 flex-1">
          <SearchInput label="Search events" value={text} onChange={setText} placeholder="Artist, event or place" />
        </div>
        <Button type="submit">Search</Button>
      </form>

      <nav aria-label="Quick filters" className="mt-5 flex flex-wrap gap-2">
        <Link to={weekendLink()} className={chip}>
          This weekend
        </Link>
        <Link to="/events?free=1" className={chip}>
          Free events
        </Link>
        {CATEGORY_OPTIONS.filter((c) => c.value !== "OTHER").map((c) => (
          <Link key={c.value} to={`/events?category=${c.value}`} className={chip}>
            {c.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
// ==========================================
// END OF FILE: frontend/src/components/HomeSearch.tsx
// ==========================================