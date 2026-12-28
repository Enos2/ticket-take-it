// ==========================================
// FILE: frontend/src/components/AreaTheme.tsx
// PURPOSE: Picks the colour theme for the section of the site being viewed.
// ==========================================
import { useLayoutEffect } from "react";
import { useLocation } from "react-router-dom";

function themeFor(path: string): "admin" | "seller" | "buyer" {
  if (/^\/admin(\/|$)/.test(path)) return "admin";
  if (path === "/seller/apply") return "buyer"; // applicants are still buyers
  if (/^\/(seller|scan)(\/|$)/.test(path)) return "seller";
  return "buyer";
}

export default function AreaTheme() {
  const { pathname } = useLocation();

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = themeFor(pathname);
  }, [pathname]);

  return null;
}
// ==========================================
// END OF FILE: frontend/src/components/AreaTheme.tsx
// ==========================================