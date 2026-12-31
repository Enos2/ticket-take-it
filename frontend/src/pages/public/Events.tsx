/*
PROJECT: Ticket Take It
PATH: frontend/src/pages/public/Events.tsx
STATUS: Cinematic 2.0 — Event discovery page
PURPOSE: Provide a polished event catalogue with searchable events,
category navigation, location and date filters, price filtering and sorting.
DETAILED EXPLANATION:
Preserves URL-driven filters, debounced search, API query construction,
Kenyan shilling conversion, filter options, infinite pagination, copied
search links and existing loading, error and empty states. This is a
presentation redesign; the event discovery behaviour remains intact.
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
    <main className="min-h-screen bg-ink">
      {/* Discovery heading */}
      <section className="relative isolate overflow-hidden border-b border-line">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
        >
          <div className="absolute -top-48 right-0 size-136 rounded-full bg-brand/10 blur-[130px]" />
          <div className="absolute inset-0 bg-[linear-gradient(115deg,rgba(11,13,18,0.98),rgba(11,13,18,0.82))]" />
        </div>

        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16">
          <div className="max-w-3xl">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-brand/25 bg-brand/5 px-3 py-1.5">
              <span className="size-1.5 rounded-full bg-brand" />
              <span className="text-[10px] font-bold tracking-[0.18em] text-brand uppercase">
                Explore experiences
              </span>
            </div>

            <h1 className="text-4xl leading-[1.05] font-black tracking-tight text-fg sm:text-5xl lg:text-6xl">
              Find your
              <span className="text-brand"> next moment.</span>
            </h1>

            <p className="mt-5 max-w-2xl text-sm leading-7 text-muted sm:text-base">
              Discover concerts, festivals, nightlife, business events and
              experiences worth getting out for.
            </p>

            <div className="mt-7 flex flex-wrap gap-3 text-xs font-semibold text-muted">
              <span className="inline-flex items-center gap-2">
                <CalendarDays className="size-4 text-brand" />
                Find dates that work
              </span>
              <span className="inline-flex items-center gap-2">
                <MapPin className="size-4 text-brand" />
                Explore by location
              </span>
              <span className="inline-flex items-center gap-2">
                <Search className="size-4 text-brand" />
                Search your interests
              </span>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:py-14">
        {/* Category navigation */}
        <div className="mb-9">
          <div className="mb-4 flex items-center gap-2">
            <ListFilter className="size-4 text-brand" aria-hidden="true" />
            <h2 className="text-xs font-bold tracking-[0.16em] text-muted uppercase">
              Browse by category
            </h2>
          </div>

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

        {/* Search and sort */}
        <div className="mb-5 grid gap-4 rounded-2xl border border-line bg-panel/65 p-4 sm:p-5 md:grid-cols-[minmax(0,1fr)_14rem_auto] md:items-end">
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
            className="md:hidden"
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

        {/* Advanced filters */}
        <div
          className={cx(
            "mb-7 overflow-hidden rounded-2xl border border-line bg-panel transition-all",
            showFilters ? "block" : "hidden",
            "md:block",
          )}
        >
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <div>
              <h2 className="text-sm font-bold text-fg">
                Refine your search
              </h2>
              <p className="mt-1 text-xs text-muted">
                Narrow results by location, date and ticket price.
              </p>
            </div>

            <SlidersHorizontal
              className="size-4 text-brand"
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

            <div className="mt-5 grid gap-5 border-t border-line pt-5 sm:grid-cols-2 lg:grid-cols-4 lg:items-end">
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

              <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm font-medium text-fg">
                <input
                  type="checkbox"
                  checked={free}
                  onChange={(event) =>
                    update({
                      free: event.target.checked ? "1" : "",
                    })
                  }
                  className="size-4 accent-brand"
                />
                Free events only
              </label>

              <div className="lg:col-span-2 lg:flex lg:justify-end">
                <button
                  type="button"
                  onClick={clearAll}
                  className="inline-flex items-center gap-2 text-xs font-semibold text-muted transition-colors hover:text-brand"
                >
                  <RotateCcw className="size-3.5" aria-hidden="true" />
                  Reset all filters
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Active filters */}
        {active.length > 0 ? (
          <div className="mb-7 rounded-2xl border border-line bg-panel/40 p-4">
            <div className="mb-3 flex items-center justify-between gap-3">
              <p className="text-xs font-bold tracking-[0.14em] text-muted uppercase">
                Active filters
              </p>

              <button
                type="button"
                onClick={clearAll}
                className="text-xs font-semibold text-brand transition-colors hover:text-white"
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
                  className="inline-flex items-center gap-2 rounded-full border border-brand/25 bg-brand/10 px-3 py-1.5 text-xs font-semibold text-fg transition-colors hover:border-brand hover:bg-brand/20"
                  aria-label={`Remove filter ${item.label}`}
                >
                  {item.label}
                  <X className="size-3.5 text-brand" aria-hidden="true" />
                </button>
              ))}

              <button
                type="button"
                onClick={copySearchLink}
                className="ml-1 px-2 py-1.5 text-xs font-semibold text-muted underline-offset-4 transition-colors hover:text-fg hover:underline"
              >
                {copied === window.location.href
                  ? "Link copied"
                  : "Copy search link"}
              </button>
            </div>
          </div>
        ) : null}

        {/* Results heading */}
        <div className="mb-6 flex flex-col justify-between gap-3 border-b border-line pb-5 sm:flex-row sm:items-end">
          <div>
            <p className="mb-2 text-[10px] font-bold tracking-[0.18em] text-brand uppercase">
              Your discovery feed
            </p>
            <h2 className="text-2xl font-extrabold tracking-tight text-fg">
              {q ? `Results for "${q}"` : "Explore events"}
            </h2>
            <p className="mt-1 text-sm text-muted">
              {query.isSuccess
                ? `${total} ${total === 1 ? "event" : "events"} found`
                : "Find something worth showing up for."}
            </p>
          </div>

          {query.isSuccess && events.length > 0 ? (
            <p className="text-xs font-medium text-muted">
              Showing {events.length} of {total}
            </p>
          ) : null}
        </div>

        {/* Results */}
        {nothingFound ? (
          <div className="rounded-2xl border border-dashed border-line bg-panel/40 px-5 py-12">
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
            </Button>
          </div>
        ) : null}
      </section>
    </main>
  );
}

/* End of file */