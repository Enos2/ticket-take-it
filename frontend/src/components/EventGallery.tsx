// ==========================================
// FILE: frontend/src/components/EventGallery.tsx
// PURPOSE: The photos and videos of an event as a grid, with a full-screen viewer.
// ==========================================
import { useCallback, useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, ImageOff, Play, X } from "lucide-react";
import { api } from "../lib/api";
import { embedUrl, thumbnailUrl } from "../lib/media";
import type { MediaItem } from "../lib/media";

// A tile picture that falls back to an icon when the link is broken.
export function Thumb({ item, className }: { item: MediaItem; className?: string }) {
  const [failed, setFailed] = useState(false);
  const src = thumbnailUrl(item);

  return (
    <span className={`relative block overflow-hidden bg-panel-2 ${className ?? ""}`}>
      {src && !failed ? (
        <img src={src} alt={item.caption ?? ""} loading="lazy" referrerPolicy="no-referrer" onError={() => setFailed(true)} className="size-full object-cover" />
      ) : (
        <span className="flex size-full items-center justify-center text-muted">
          {item.kind === "IMAGE" ? <ImageOff className="size-6" aria-hidden="true" /> : null}
        </span>
      )}
      {item.kind === "VIDEO" ? (
        <span className="absolute inset-0 flex items-center justify-center bg-black/30">
          <span className="flex size-11 items-center justify-center rounded-full bg-black/70 text-white">
            <Play className="size-5 fill-white" aria-hidden="true" />
          </span>
        </span>
      ) : null}
    </span>
  );
}

function Viewer({ items, index, onIndex, onClose }: { items: MediaItem[]; index: number; onIndex: (i: number) => void; onClose: () => void }) {
  const item = items[index];
  const closeRef = useRef<HTMLButtonElement>(null);

  const go = useCallback(
    (step: number) => onIndex((index + step + items.length) % items.length),
    [index, items.length, onIndex]
  );

  useEffect(() => {
    closeRef.current?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowLeft") go(-1);
      else if (e.key === "ArrowRight") go(1);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, onClose]);

  const video = embedUrl(item);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Event gallery"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/90 p-4"
      onClick={onClose}
    >
      <button
        ref={closeRef}
        type="button"
        onClick={onClose}
        aria-label="Close gallery"
        className="absolute top-4 right-4 rounded-full bg-white/10 p-2 text-white transition-colors hover:bg-white/20"
      >
        <X className="size-6" aria-hidden="true" />
      </button>

      <div className="flex w-full max-w-5xl items-center gap-3" onClick={(e) => e.stopPropagation()}>
        {items.length > 1 ? (
          <button type="button" onClick={() => go(-1)} aria-label="Previous" className="rounded-full bg-white/10 p-2 text-white transition-colors hover:bg-white/20">
            <ChevronLeft className="size-6" aria-hidden="true" />
          </button>
        ) : null}

        <div className="min-w-0 flex-1">
          {video ? (
            <div className="aspect-video w-full overflow-hidden rounded-xl bg-black">
              <iframe
                key={item.id}
                src={video}
                title={item.caption ?? "Event video"}
                className="size-full"
                allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                allowFullScreen
                referrerPolicy="strict-origin-when-cross-origin"
              />
            </div>
          ) : (
            <img src={item.url} alt={item.caption ?? ""} referrerPolicy="no-referrer" className="mx-auto max-h-[78vh] max-w-full rounded-xl object-contain" />
          )}
          {item.caption ? <p className="mt-3 text-center text-sm text-white/80">{item.caption}</p> : null}
          <p className="mt-1 text-center text-xs text-white/50">
            {index + 1} of {items.length}
          </p>
        </div>

        {items.length > 1 ? (
          <button type="button" onClick={() => go(1)} aria-label="Next" className="rounded-full bg-white/10 p-2 text-white transition-colors hover:bg-white/20">
            <ChevronRight className="size-6" aria-hidden="true" />
          </button>
        ) : null}
      </div>
    </div>
  );
}

export default function EventGallery({ eventId }: { eventId: string }) {
  const [open, setOpen] = useState<number | null>(null);

  const query = useQuery({
    queryKey: ["media", eventId],
    queryFn: () => api.get<MediaItem[]>(`/events/${eventId}/media`),
    staleTime: 60_000,
  });

  const close = useCallback(() => setOpen(null), []);

  // The gallery is a bonus: if it fails or is empty, the page simply goes without it.
  if (!query.data || query.data.length === 0) return null;
  const items = query.data;

  return (
    <section className="mt-10" aria-label="Photos and videos">
      <h2 className="mb-4 text-sm font-semibold tracking-widest text-gold uppercase">Photos and videos</h2>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {items.map((item, i) => (
          <li key={item.id}>
            <button
              type="button"
              onClick={() => setOpen(i)}
              aria-label={item.caption ?? (item.kind === "VIDEO" ? "Play video" : "View photo")}
              className="block w-full overflow-hidden rounded-xl border border-line transition-transform hover:scale-[1.02] focus-visible:outline-2 focus-visible:outline-gold"
            >
              <Thumb item={item} className="aspect-4/3 w-full" />
            </button>
          </li>
        ))}
      </ul>

      {open !== null ? <Viewer items={items} index={open} onIndex={setOpen} onClose={close} /> : null}
    </section>
  );
}
// ==========================================
// END OF FILE: frontend/src/components/EventGallery.tsx
// ==========================================