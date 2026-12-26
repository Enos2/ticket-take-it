// ==========================================
// FILE: frontend/src/components/NotificationBell.tsx
// PURPOSE: The bell in the navbar: what needs attention, with an unread count.
// ==========================================
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Bell } from "lucide-react";
import { api } from "../lib/api";

interface Notice {
  id: string;
  title: string;
  body: string;
  href: string;
}

function readSeen(key: string): string[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
    return Array.isArray(value) ? (value as string[]) : [];
  } catch {
    return [];
  }
}

export default function NotificationBell({ userId }: { userId: string }) {
  const key = `tti.seen.${userId}`;
  const [open, setOpen] = useState(false);
  const [seen, setSeen] = useState(() => readSeen(key));

  const query = useQuery({
    queryKey: ["notifications", userId],
    queryFn: () => api.get<Notice[]>("/notifications"),
    refetchInterval: 60_000,
  });

  const items = query.data ?? [];
  const unread = items.filter((n) => !seen.includes(n.id)).length;

  // Everything listed is marked as seen when the panel closes, so new items stay highlighted while it is read.
  function close() {
    const ids = items.map((n) => n.id);
    setSeen(ids);
    setOpen(false);
    try {
      localStorage.setItem(key, JSON.stringify(ids));
    } catch {
      /* not remembering is fine */
    }
  }

  return (
    <div className="relative" onKeyDown={(e) => e.key === "Escape" && close()}>
      <button
        type="button"
        onClick={() => (open ? close() : setOpen(true))}
        aria-expanded={open}
        aria-label={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"}
        className="relative flex size-9 items-center justify-center rounded-lg text-muted hover:bg-panel hover:text-fg"
      >
        <Bell className="size-5" aria-hidden="true" />
        {unread > 0 ? (
          <span className="absolute top-0.5 right-0.5 min-w-4 rounded-full bg-brand px-1 text-center text-[10px] leading-4 font-bold text-white">{unread}</span>
        ) : null}
      </button>

      {open ? (
        <div className="absolute top-11 right-0 z-50 max-h-96 w-72 overflow-y-auto rounded-xl border border-line bg-panel p-1.5 shadow-2xl">
          {items.length === 0 ? <p className="p-3 text-sm text-muted">{query.isError ? "Could not load notifications." : "Nothing new."}</p> : null}
          {items.map((n) => (
            <Link key={n.id} to={n.href} onClick={close} className="block rounded-lg p-3 hover:bg-panel-2">
              <span className={`block text-sm font-semibold ${seen.includes(n.id) ? "text-fg" : "text-gold"}`}>{n.title}</span>
              <span className="block text-xs text-muted">{n.body}</span>
            </Link>
          ))}
        </div>
      ) : null}
    </div>
  );
}
// ==========================================
// END OF FILE: frontend/src/components/NotificationBell.tsx
// ==========================================