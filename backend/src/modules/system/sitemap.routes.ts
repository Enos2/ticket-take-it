// ==========================================
// FILE: backend/src/modules/system/sitemap.routes.ts
// PURPOSE: Lists public pages and upcoming events for search engines.
// ==========================================
import { Router } from "express";
import { prisma } from "../../config/database";
import { env } from "../../config/env";

const router = Router();

const escapeXml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

router.get("/sitemap.xml", async (_req, res, next) => {
  try {
    const base = env.APP_URL.replace(/\/+$/, "");
    const events = await prisma.event.findMany({
      where: { status: { in: ["PUBLISHED", "SOLD_OUT"] }, endsAt: { gt: new Date() } },
      select: { slug: true },
      orderBy: { startsAt: "asc" },
      take: 5000,
    });

    const paths = ["/", "/events", ...events.map((e: { slug: string }) => `/events/${e.slug}`)];
    const urls = paths.map((path) => `  <url><loc>${escapeXml(base + path)}</loc></url>`).join("\n");

    res.set("Cache-Control", "public, max-age=3600");
    res.type("application/xml").send(
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.w3.org/2000/svg">\n${urls}\n</urlset>\n`.replace(
        "http://www.w3.org/2000/svg",
        "http://www.sitemaps.org/schemas/sitemap/0.9"
      )
    );
  } catch (err) {
    next(err);
  }
});

export default router;
// ==========================================
// END OF FILE: backend/src/modules/system/sitemap.routes.ts
// ==========================================