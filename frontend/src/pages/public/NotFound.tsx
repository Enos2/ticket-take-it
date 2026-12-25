// ==========================================
// FILE: frontend/src/pages/public/NotFound.tsx
// PURPOSE: Shown for addresses that don't exist, with a way to search for events.
// ==========================================
import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Compass } from "lucide-react";
import EmptyState from "../../components/ui/EmptyState";
import SearchInput from "../../components/ui/SearchInput";
import { buttonClasses } from "../../components/ui/styles";
import { useTitle } from "../../lib/useTitle";

export default function NotFound() {
  useTitle("Page not found");
  const navigate = useNavigate();
  const [text, setText] = useState("");

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const q = text.trim();
    navigate(q ? `/events?q=${encodeURIComponent(q)}` : "/events");
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-20 sm:px-6">
      <EmptyState
        icon={<Compass className="size-6" aria-hidden="true" />}
        title="Page not found"
        text="The page you are looking for doesn't exist or has moved."
        action={
          <Link to="/" className={buttonClasses("primary")}>
            Back to home
          </Link>
        }
      />
      <form onSubmit={handleSubmit} className="mx-auto mt-8 max-w-md">
        <SearchInput label="Or search for an event, then press Enter" value={text} onChange={setText} placeholder="Jazz, comedy, conference" />
      </form>
    </div>
  );
}
// ==========================================
// END OF FILE: frontend/src/pages/public/NotFound.tsx
// ==========================================