// ==========================================
// FILE: backend/src/modules/engagement/organizers.routes.ts
// PURPOSE: The public organiser profile and calendar feed. Anyone can read them.
// ==========================================
import { Router, Request, Response, NextFunction } from "express";
import { z } from "zod";
import { prisma } from "../../config/database";
import { env } from "../../config/env";
import { parse } from "../../utils/parse";
import { getOrganizer } from "./engagement.service";

const router = Router();

const idParam = z.object({ id: z.string().min(1).max(64) });

// Calendar files need special characters escaped, UTC times and short lines.
const icsText = (s: string) => s.replace(/\\/g, "\\\\").replace(/([,;])/g, "\\$1").replace(/\r?\n/g, "\\n");
const icsTime = (d: Date) => d.toISOString().replace(/[-:]|\.\d{3}/g, "");
const fold = (line: string) => line.match(/.{1,70}/gu)?.join("\r\n ") ?? line;

router.get("/:id", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = parse(idParam, req.params);
    res.json({ success: true, data: await getOrganizer(id) });
  } catch (err) {
    next(err);
  }
});

router.get("/:id/calendar.ics", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = parse(idParam, req.params);
    const organizer = await getOrganizer(id); // refuses unknown or inactive organisers
    const events = await prisma.event.findMany({
      where: { sellerId: id, status: { in: ["PUBLISHED", "SOLD_OUT"] }, endsAt: { gt: new Date() } },
      select: { id: true, slug: true, title: true, venue: true, city: true, startsAt: true, endsAt: true },
      orderBy: { startsAt: "asc" },
      take: 200,
    });

    const base = env.APP_URL.replace(/\/+$/, "");
    const stamp = icsTime(new Date());
    const lines = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Ticket Take It//Organiser Events//EN",
      `X-WR-CALNAME:${icsText(organizer.businessName)}`,
    ];
    for (const e of events) {
      lines.push(
        "BEGIN:VEVENT",
        `UID:${e.id}@ticket-take-it`,
        `DTSTAMP:${stamp}`,
        `DTSTART:${icsTime(e.startsAt)}`,
        `DTEND:${icsTime(e.endsAt)}`,
        `SUMMARY:${icsText(e.title)}`,
        `LOCATION:${icsText(`${e.venue}, ${e.city}`)}`,
        `URL:${base}/events/${e.slug}`,
        "END:VEVENT"
      );
    }
    lines.push("END:VCALENDAR");

    res.set("Cache-Control", "public, max-age=3600");
    res.type("text/calendar").send(lines.map(fold).join("\r\n") + "\r\n");
  } catch (err) {
    next(err);
  }
});

export default router;
// ==========================================
// END OF FILE: backend/src/modules/engagement/organizers.routes.ts
// ==========================================