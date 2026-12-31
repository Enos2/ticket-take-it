/*
PROJECT: Ticket Take It
PATH: frontend/src/components/AreaTheme.tsx
STATUS: Cinematic 2.0 — Unified theme controller
PURPOSE: Identify the current application area without changing the brand palette.
DETAILED EXPLANATION:
Preserves route-based area metadata for buyer, seller and admin pages.
All areas now share the same global visual identity.
*/

import { useLayoutEffect } from "react";
import { useLocation } from "react-router-dom";

type AppArea = "admin" | "seller" | "buyer";

function areaFor(path: string): AppArea {
  if (/^\/admin(\/|$)/.test(path)) return "admin";

  if (path === "/seller/apply") return "buyer";

  if (/^\/(seller|scan)(\/|$)/.test(path)) return "seller";

  return "buyer";
}

export default function AreaTheme() {
  const { pathname } = useLocation();

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = areaFor(pathname);
  }, [pathname]);

  return null;
}

/* End of file */