
/*
 * PROJECT: Ticket Take It
 * PATH: frontend/src/pages/public/Events.tsx
 * STATUS: Pure-contrast event discovery redesign
 * PURPOSE: Provide a focused, searchable event catalogue.
 * DETAILED EXPLANATION:
 * - Preserves URL-driven search, category, location, date and price filters.
 * - Preserves sorting, debounced search and infinite pagination.
 * - Preserves the existing event API query and response contracts.
 * - Preserves filter options, active-filter removal and shareable search links.
 * - Uses only pure black, white and electric orange in the page presentation.
 * - Removes gradients, glows, blended backgrounds and muddy charcoal surfaces.
 */

import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import {
  SearchX,
  SlidersHorizontal,
  X,
  Search,
  CalendarDays,
  MapPin,
  RotateCcw,
  ListFilter,
  ArrowUpRight,
} from "lucide-react";

import EventGrid from "../../components/EventGrid";
import Button from "../../components/ui/Button";
import Chips from "../../components/ui/Chips";
import EmptyState from "../../components/ui/EmptyState";
import { Field, SelectField } from "../../components/ui/Field";
import SearchInput from "../../components/ui/SearchInput";
import { CATEGORY_LABEL, CATEGORY_OPTIONS } from "../../lib/categories";
import { api } from "../../lib/api";
import { cx } from "../../lib/cx";
import { formatDate } from "../../lib/format";
import { useDebouncedValue } from "../../lib/useDebounce";
import { useTitle } from "../../lib/useTitle";
import type { EventFilterOptions, EventSummary } from "../../lib/types";

const PAGE_SIZE = 12;

const SORTS = [
  { value: "soonest", label: "Soonest first" },
  { value: "newest", label: "Newest listed" },
  { value: "popular", label: "Most popular" },
];

function toApiQuery(params: URLSearchParams, page: number): string {
  const output = new URLSearchParams({
    page: String(page),
    limit: String(PAGE_SIZE),
  });

  for (const key of [
    "q",
    "city",
    "country",
    "category",
    "from",
    "to",
    "sort",
  ]) {
    const value = params.get(key);
    if (value) output.set(key, value);
  }

  if (params.get("free") === "1") {
    output.set("free", "true");
  }

  const max = params.get("max");

  if (max && Number.isFinite(Number(max)) && Number(max) >= 0) {
    output.set("maxPriceCents", String(Math.round(Number(max) * 100)));
  }

  return output.toString();
}

export default function Events() {
  useTitle("Events");

  const [params, setParams] = useSearchParams();
  const [showFilters, setShowFilters] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);

  const get = (key: string) => params.get(key) ?? "";

  const q = get("q");
  const city = get("city");
  const country = get("country");
  const category = get("category");
  const from = get("from");
  const to = get("to");
  const max = get("max");
  const free = get("free") === "1";
  const sort = get("sort") || "soonest";

  const [text, setText] = useState(q);
  const debounced = useDebouncedValue(text.trim(), 400);

  function update(changes: Record<string, string>) {
    setParams(
      (previous) => {
        const next = new URLSearchParams(previous);

        for (const [key, value] of Object.entries(changes)) {
          if (value) next.set(key, value);
          else next.delete(key);
        }

        return next;
      },
      { replace: true },
    );
  }

  useEffect(() => {
    if (debounced !== q) {
      update({ q: debounced });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);

  useEffect(() => {
    setText(q);
  }, [q]);

  function clearAll() {
    setText("");
    setParams({}, { replace: true });
  }

  const options = useQuery({
    queryKey: ["event-filters"],
    queryFn: () => api.get<EventFilterOptions>("/events/filters"),
    staleTime: 5 * 60_000,
  });

  const rangeBad = Boolean(from && to && from > to);

  const query = useInfiniteQuery({
    queryKey: ["events", "search", params.toString()],
    initialPageParam: 1,
    enabled: !rangeBad,
    queryFn: ({ pageParam }) =>
      api.list<EventSummary>(
        `/events?${toApiQuery(params, pageParam)}`,
      ),
    getNextPageParam: (last) =>
      last.meta.page * last.meta.limit < last.meta.total
        ? last.meta.page + 1
        : undefined,
  });

  const events = query.data?.pages.flatMap((page) => page.items) ?? [];
  const total = query.data?.pages[0]?.meta.total ?? 0;

  const active: { label: string; clear: () => void }[] = [];

  if (q) {
    active.push({
      label: `"${q}"`,
      clear: () => {
        setText("");
        update({ q: "" });
      },
    });
  }

  if (city) {
    active.push({ label: city, clear: () => update({ city: "" }) });
  }

  if (country) {
    active.push({
      label: country,
      clear: () => update({ country: "" }),
    });
  }

  if (category) {
    active.push({
      label: CATEGORY_LABEL[category] ?? category,
      clear: () => update({ category: "" }),
    });
  }

  if (from) {
    active.push({
      label: `From ${formatDate(`${from}T12:00:00+03:00`)}`,
      clear: () => update({ from: "" }),
    });
  }

  if (to) {
    active.push({
      label: `Until ${formatDate(`${to}T12:00:00+03:00`)}`,
      clear: () => update({ to: "" }),
    });
  }

  if (free) {
    active.push({
      label: "Free events",
      clear: () => update({ free: "" }),
    });
  }

  if (max) {
    active.push({
      label: `Up to KES ${max}`,
      clear: () => update({ max: "" }),
    });
  }

  const filterCount = active.filter(
    (item) => !item.label.startsWith('"'),
  ).length;

  const nothingFound = query.isSuccess && events.length === 0;

  function copySearchLink() {
    const url = window.location.href;

    navigator.clipboard
      .writeText(url)
      .then(() => setCopied(url))
      .catch(() => setCopied(null));
  }

  return (
    <main className="min-h-screen bg-black text-white">
      <section className="border-b border-white/15 bg-black">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <div className="max-w-4xl">
            <div className="mb-6 inline-flex items-center gap-3 border-l-4 border-[#FF5A1F] pl-3">
              <span className="text-[10px] font-black uppercase tracking-[0.2em] text-white">
                Ticket Take It / Discover
              </span>
            </div>

            <h1 className="max-w-4xl text-5xl font-black leading-[0.98] tracking-[-0.06em] text-white sm:text-6xl lg:text-7xl">
              Find your next
              <span className="block text-[#FF5A1F]">reason to go out.</span>
            </h1>

            <p className="mt-6 max-w-2xl text-sm leading-7 text-white/65 sm:text-base">
              Discover concerts, festivals, nightlife, business events and
              experiences worth making time for.
            </p>

            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-xs font-bold text-white/65">
              <span className="inline-flex items-center gap-2">
                <CalendarDays className="size-4 text-[#FF5A1F]" />
                Dates that work
              </span>
              <span className="inline-flex items-center gap-2">
                <MapPin className="size-4 text-[#FF5A1F]" />
                Places to discover
              </span>
              <span className="inline-flex items-center gap-2">
                <Search className="size-4 text-[#FF5A1F]" />
                Experiences to find
              </span>
            </div>
          </div>

          <div className="mt-12 grid grid-cols-3 border-y border-white/15 sm:max-w-2xl">
            <div className="py-4 pr-4">
              <p className="text-2xl font-black text-white sm:text-3xl">01</p>
              <p className="mt-1 text-[10px] font-bold uppercase tracking-wider text-white/45">
                Discover
              </p>
            </div>
            <div className="border-x border-white/15 px-4 py-4">
              <p className="text-2xl font-black text-white sm:text-3xl">02</p>
              <p className="mt-1 text-[10px] font-bold uppercase tracking-wider text-white/45">
                Choose
              </p>
            </div>
            <div className="py-4 pl-4">
              <p className="text-2xl font-black text-[#FF5A1F] sm:text-3xl">03</p>
              <p className="mt-1 text-[10px] font-bold uppercase tracking-wider text-white/45">
                Experience
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ListFilter className="size-4 text-[#FF5A1F]" aria-hidden="true" />
            <h2 className="text-xs font-black uppercase tracking-[0.16em] text-white">
              Browse by category
            </h2>
          </div>
          <span className="text-[10px] font-semibold uppercase tracking-wider text-white/40">
            Choose your scene
          </span>
        </div>

        <div className="border-y border-white/15 py-4">
          <Chips
            label="Category"
            options={[
              { label: "All", value: "" },
              ...CATEGORY_OPTIONS,
            ]}
            value={category}
            onChange={(value) => update({ category: value })}
          />
        </div>

        <div className="mt-10 border border-white/15 bg-black">
          <div className="flex flex-col gap-4 border-b border-white/15 p-4 sm:p-5 md:grid md:grid-cols-[minmax(0,1fr)_14rem_auto] md:items-end">
            <div className="min-w-0">
              <SearchInput
                label="Search events"
                value={text}
                onChange={setText}
                placeholder="Event, artist, venue, city or organiser"
              />
            </div>

            <SelectField
              label="Sort by"
              value={sort}
              onChange={(event) =>
                update({
                  sort:
                    event.target.value === "soonest"
                      ? ""
                      : event.target.value,
                })
              }
            >
              {SORTS.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </SelectField>

            <Button
              variant="secondary"
              className="border-white/20 bg-black text-white hover:border-[#FF5A1F] hover:text-[#FF5A1F] md:hidden"
              icon={
                <SlidersHorizontal
                  className="size-4"
                  aria-hidden="true"
                />
              }
              aria-expanded={showFilters}
              onClick={() => setShowFilters((value) => !value)}
            >
              Filters{filterCount > 0 ? ` (${filterCount})` : ""}
            </Button>
          </div>

          <div
            className={cx(
              "overflow-hidden bg-black",
              showFilters ? "block" : "hidden",
              "md:block",
            )}
          >
            <div className="flex items-center justify-between border-b border-white/15 px-5 py-4">
              <div>
                <h2 className="text-sm font-black text-white">
                  Refine your search
                </h2>
                <p className="mt-1 text-xs text-white/45">
                  Narrow results by location, date and ticket price.
                </p>
              </div>

              <SlidersHorizontal
                className="size-4 text-[#FF5A1F]"
                aria-hidden="true"
              />
            </div>

            <div className="p-5">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <SelectField
                  label="City"
                  value={city}
                  onChange={(event) =>
                    update({ city: event.target.value })
                  }
                >
                  <option value="">Any city</option>
                  {(options.data?.cities ?? []).map((item) => (
                    <option key={item.name} value={item.name}>
                      {item.name} ({item.count})
                    </option>
                  ))}
                </SelectField>

                <SelectField
                  label="Country"
                  value={country}
                  onChange={(event) =>
                    update({ country: event.target.value })
                  }
                >
                  <option value="">Any country</option>
                  {(options.data?.countries ?? []).map((item) => (
                    <option key={item.name} value={item.name}>
                      {item.name} ({item.count})
                    </option>
                  ))}
                </SelectField>

                <Field
                  label="From"
                  type="date"
                  value={from}
                  onChange={(event) =>
                    update({ from: event.target.value })
                  }
                />

                <Field
                  label="Until"
                  type="date"
                  value={to}
                  min={from || undefined}
                  onChange={(event) =>
                    update({ to: event.target.value })
                  }
                  error={
                    rangeBad
                      ? "Must be on or after the start date"
                      : undefined
                  }
                />
              </div>

              <div className="mt-5 grid gap-5 border-t border-white/15 pt-5 sm:grid-cols-2 lg:grid-cols-4 lg:items-end">
                <Field
                  label="Highest ticket price (KES)"
                  inputMode="numeric"
                  placeholder="2000"
                  value={max}
                  onChange={(event) =>
                    update({
                      max: event.target.value.replace(/[^\d]/g, ""),
                    })
                  }
                  hint="Events with at least one ticket at or below this price."
                />

                <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm font-semibold text-white">
                  <input
                    type="checkbox"
                    checked={free}
                    onChange={(event) =>
                      update({
                        free: event.target.checked ? "1" : "",
                      })
                    }
                    className="size-4 accent-[#FF5A1F]"
                  />
                  Free events only
                </label>

                <div className="lg:col-span-2 lg:flex lg:justify-end">
                  <button
                    type="button"
                    onClick={clearAll}
                    className="inline-flex items-center gap-2 text-xs font-bold text-white/55 transition-colors hover:text-[#FF5A1F]"
                  >
                    <RotateCcw className="size-3.5" aria-hidden="true" />
                    Reset all filters
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {active.length > 0 ? (
          <div className="mt-6 border-b border-white/15 pb-5">
            <div className="mb-3 flex items-center justify-between gap-3">
              <p className="text-[10px] font-black uppercase tracking-[0.16em] text-white/45">
                Active filters
              </p>

              <button
                type="button"
                onClick={clearAll}
                className="text-xs font-bold text-[#FF5A1F] hover:text-white"
              >
                Clear all
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {active.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={item.clear}
                  className="inline-flex items-center gap-2 border border-white/20 bg-black px-3 py-2 text-xs font-semibold text-white transition-colors hover:border-[#FF5A1F]"
                  aria-label={`Remove filter ${item.label}`}
                >
                  {item.label}
                  <X className="size-3.5 text-[#FF5A1F]" aria-hidden="true" />
                </button>
              ))}

              <button
                type="button"
                onClick={copySearchLink}
                className="ml-1 px-2 py-2 text-xs font-semibold text-white/50 underline-offset-4 transition-colors hover:text-[#FF5A1F] hover:underline"
              >
                {copied === window.location.href
                  ? "Link copied"
                  : "Copy search link"}
              </button>
            </div>
          </div>
        ) : null}

        <div className="mb-6 mt-10 flex flex-col justify-between gap-3 border-b border-white/15 pb-5 sm:flex-row sm:items-end">
          <div>
            <p className="mb-2 text-[10px] font-black uppercase tracking-[0.18em] text-[#FF5A1F]">
              Your discovery feed
            </p>
            <h2 className="text-2xl font-black tracking-tight text-white sm:text-3xl">
              {q ? `Results for "${q}"` : "Explore events"}
            </h2>
            <p className="mt-2 text-sm text-white/50">
              {rangeBad
                ? "Check your selected date range."
                : query.isSuccess
                  ? `${total} ${total === 1 ? "event" : "events"} found`
                  : "Find something worth showing up for."}
            </p>
          </div>

          {query.isSuccess && events.length > 0 ? (
            <p className="text-xs font-semibold text-white/45">
              Showing {events.length} of {total}
            </p>
          ) : null}
        </div>

        {nothingFound ? (
          <div className="border border-dashed border-white/20 bg-black px-5 py-12">
            <EmptyState
              icon={<SearchX className="size-6" aria-hidden="true" />}
              title="No events match your search"
              text={
                active.length > 0
                  ? "Try removing a filter or searching for something else."
                  : "New experiences are added all the time. Check back soon."
              }
              action={
                active.length > 0 ? (
                  <Button variant="secondary" onClick={clearAll}>
                    Clear all filters
                  </Button>
                ) : undefined
              }
            />
          </div>
        ) : (
          <EventGrid
            events={events}
            loading={query.isPending && !rangeBad}
            error={query.isError ? query.error : null}
            onRetry={() => void query.refetch()}
          />
        )}

        {query.hasNextPage ? (
          <div className="mt-10 flex justify-center">
            <Button
              variant="secondary"
              loading={query.isFetchingNextPage}
              onClick={() => void query.fetchNextPage()}
            >
              Load more events
              <ArrowUpRight className="ml-2 size-4" aria-hidden="true" />
            </Button>
          </div>
        ) : null}
      </section>
    </main>
  );
}

/*
 * END OF FILE: frontend/src/pages/public/Events.tsx
 */
