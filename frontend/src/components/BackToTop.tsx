// ==========================================
// FILE: frontend/src/components/BackToTop.tsx
// PURPOSE: A button that returns to the top of a long page.
// ==========================================
import { useEffect, useState } from "react";
import { ArrowUp } from "lucide-react";

export default function BackToTop() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 600);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  if (!visible) return null;

  return (
    <button
      type="button"
      aria-label="Back to top"
      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      className="fixed right-4 bottom-4 z-40 rounded-full bg-brand p-3 text-white shadow-lg shadow-brand/40 transition-transform hover:-translate-y-0.5"
    >
      <ArrowUp className="size-5" aria-hidden="true" />
    </button>
  );
}
// ==========================================
// END OF FILE: frontend/src/components/BackToTop.tsx
// ==========================================
