// ==========================================
// FILE: backend/src/modules/media/media.rules.ts
// PURPOSE: Pure helpers for gallery links: understand a YouTube or Vimeo link, and check a picture link.
// ==========================================

export type VideoProvider = "youtube" | "vimeo";

export interface ParsedVideo {
  provider: VideoProvider;
  videoId: string;
}

const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;
const VIMEO_ID = /^\d{6,12}$/;

// Understands the usual YouTube and Vimeo links and returns the video's id. Returns null for anything else, so a link to some other site is never embedded.
export function parseVideoUrl(input: string): ParsedVideo | null {
  let url: URL;
  try {
    url = new URL(input.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:") return null;

  const host = url.hostname.toLowerCase().replace(/^www\./, "");
  const parts = url.pathname.split("/").filter(Boolean);

  if (host === "youtu.be") {
    return parts[0] && YOUTUBE_ID.test(parts[0]) ? { provider: "youtube", videoId: parts[0] } : null;
  }

  if (host === "youtube.com" || host === "m.youtube.com" || host === "youtube-nocookie.com") {
    const fromQuery = url.searchParams.get("v");
    if (parts[0] === "watch" && fromQuery && YOUTUBE_ID.test(fromQuery)) return { provider: "youtube", videoId: fromQuery };
    if ((parts[0] === "embed" || parts[0] === "shorts" || parts[0] === "live") && parts[1] && YOUTUBE_ID.test(parts[1])) {
      return { provider: "youtube", videoId: parts[1] };
    }
    return null;
  }

  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const id = host === "player.vimeo.com" ? (parts[0] === "video" ? parts[1] : undefined) : parts[0];
    return id && VIMEO_ID.test(id) ? { provider: "vimeo", videoId: id } : null;
  }

  return null;
}

// A picture link must be a plain https address: no sign-in details inside it, and not a bare IP address or "localhost".
export function isSafeImageUrl(input: string): boolean {
  let url: URL;
  try {
    url = new URL(input.trim());
  } catch {
    return false;
  }
  if (url.protocol !== "https:") return false;
  if (url.username || url.password) return false;

  const host = url.hostname.toLowerCase();
  if (host === "localhost" || host.endsWith(".local") || host.endsWith(".internal")) return false;
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.includes(":")) return false; // IPv4 or IPv6 address
  return host.includes(".");
}
// ==========================================
// END OF FILE: backend/src/modules/media/media.rules.ts
// ==========================================