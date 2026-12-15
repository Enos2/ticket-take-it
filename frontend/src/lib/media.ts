// ==========================================
// FILE: frontend/src/lib/media.ts
// PURPOSE: Types and link helpers for the event photo and video gallery.
// ==========================================

export type MediaKind = "IMAGE" | "VIDEO";

export interface MediaItem {
  id: string;
  kind: MediaKind;
  url: string;
  videoProvider: "youtube" | "vimeo" | null;
  videoId: string | null;
  caption: string | null;
  sortOrder: number;
}

export interface AddMediaPayload {
  kind: MediaKind;
  url: string;
  caption?: string;
}

// The address to play a video inside the page. The ids were checked by the server, so they are safe to put in a link.
export function embedUrl(item: MediaItem): string | null {
  if (item.kind !== "VIDEO" || !item.videoId) return null;
  if (item.videoProvider === "youtube") return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(item.videoId)}`;
  if (item.videoProvider === "vimeo") return `https://player.vimeo.com/video/${encodeURIComponent(item.videoId)}`;
  return null;
}

// The small picture for a gallery tile. Vimeo has no fixed thumbnail address, so it gets null and the tile shows a play icon.
export function thumbnailUrl(item: MediaItem): string | null {
  if (item.kind === "IMAGE") return item.url;
  if (item.videoProvider === "youtube" && item.videoId) return `https://i.ytimg.com/vi/${encodeURIComponent(item.videoId)}/hqdefault.jpg`;
  return null;
}
// ==========================================
// END OF FILE: frontend/src/lib/media.ts
// ==========================================