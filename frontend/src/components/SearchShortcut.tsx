// ==========================================
// FILE: frontend/src/components/SearchShortcut.tsx
// PURPOSE: Pressing "/" goes to event search.
// ==========================================
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";

export default function SearchShortcut() {
  const navigate = useNavigate();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      // Never while someone is typing.
      if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey || target.closest("input, textarea, select, [contenteditable]")) return;
      e.preventDefault();
      const box = document.querySelector<HTMLInputElement>('input[type="search"]');
      if (box) box.focus();
      else navigate("/events");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [navigate]);

  return null;
}
// ==========================================
// END OF FILE: frontend/src/components/SearchShortcut.tsx
// ==========================================