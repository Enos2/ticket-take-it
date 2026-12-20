// ==========================================
// FILE: backend/src/modules/events/events.routes.ts
// PURPOSE: Routes for events: search, discovery, management, duplication, nested ticket, seating and given-out ticket routes.
// ==========================================
import { Router, Request, Response, NextFunction } from "express";
import { z } from "zod";
import { authenticate, authorize } from "../../middleware/auth.middleware";
import { validate } from "../../middleware/validate.middleware";
import { ApiError } from "../../utils/ApiError";
import { parse } from "../../utils/parse";
import { createEventSchema, updateEventSchema } from "./events.schema";
import * as controller from "./events.controller";
import * as discovery from "./discovery.controller";
import { duplicateEvent } from "./duplicate.service";
import ticketRoutes from "../tickets/tickets.routes";
import compsRoutes from "./comps.routes";
import seatingRoutes from "../seating/seating.routes";
import promoRoutes from "../promos/promo.routes";
import waitlistRoutes from "../waitlist/waitlist.routes";
import reviewRoutes from "../reviews/reviews.routes";
import mediaRoutes from "../media/media.routes";
import analyticsRoutes from "../analytics/analytics.routes";
import messageRoutes from "../messages/messages.routes";
import { recommended } from "../recommendations/recommendations.controller";

const router = Router();

const manage = [authenticate, authorize("SELLER", "ADMIN")];

const eventIdParam = z.object({ eventId: z.string().min(1).max(64) });
const duplicateBody = z.object({
  startsAt: z.string().datetime({ offset: true }),
  endsAt: z.string().datetime({ offset: true }),
});

// Public: search, discovery and the event page. The fixed paths must stay above /:slug.
router.get("/", discovery.search);
router.get("/filters", discovery.filters);
router.get("/trending", discovery.trending);
router.get("/lookup", discovery.lookup);
router.get("/recommended", authenticate, recommended); // events picked for the signed-in person

// Nested route: /events/:eventId/tickets
router.use("/:eventId/tickets", ticketRoutes);

// Nested route: /events/:eventId/comps (seller / admin: give out held-back tickets)
router.use("/:eventId/comps", compsRoutes);

// Nested route: /events/:eventId/seating (public seat map, seller seat layout and kept seats)
router.use("/:eventId/seating", seatingRoutes);

// Nested route: /events/:eventId/promos (seller manages promo codes, buyers check one at checkout)
router.use("/:eventId/promos", promoRoutes);

// Nested route: /events/:eventId/waitlist (join a sold-out event's waitlist, see my place, organiser view)
router.use("/:eventId/waitlist", waitlistRoutes);

// Nested route: /events/:eventId/reviews (public ratings, and reviews from people who attended)
router.use("/:eventId/reviews", reviewRoutes);

// Nested route: /events/:eventId/media (the photo and video gallery)
router.use("/:eventId/media", mediaRoutes);

// Nested route: /events/:eventId/analytics (sales numbers for the organiser)
router.use("/:eventId/analytics", analyticsRoutes);

// Nested route: /events/:eventId/messages (the organiser messages everyone who holds a ticket)
router.use("/:eventId/messages", messageRoutes);

router.get("/:slug/similar", discovery.similar);
router.get("/:slug", discovery.detail);

// Seller / admin management
router.post("/", ...manage, validate(createEventSchema), controller.create);
router.patch("/:eventId", ...manage, validate(updateEventSchema), controller.update);
router.post("/:eventId/submit", ...manage, controller.submit); // send for review
router.post("/:eventId/withdraw", ...manage, controller.withdraw); // take it back out of review
router.post("/:eventId/publish", ...manage, controller.publish); // admin: publish now. seller: same as submit
router.post("/:eventId/unpublish", ...manage, controller.unpublish);
router.post("/:eventId/cancel", ...manage, controller.cancel);
router.delete("/:eventId", ...manage, controller.remove);

// Copy an event to new dates, as a new draft
router.post("/:eventId/duplicate", ...manage, async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) throw ApiError.unauthorized();
    const { eventId } = parse(eventIdParam, req.params);
    const body = parse(duplicateBody, req.body);
    const data = await duplicateEvent(req.user.sub, req.user.role, eventId, body);
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

export default router;
// ==========================================
// END OF FILE: backend/src/modules/events/events.routes.ts
// ==========================================