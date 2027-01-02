// ==========================================
// FILE: backend/src/routes/index.ts
// PURPOSE: Master router.
// LOCATION: backend/src/routes/index.ts
// ==========================================

import { Router } from "express";
import adminGate from "../middleware/adminGate.middleware";
import authRoutes from "../modules/auth/auth.routes";
import usersRoutes from "../modules/users/users.routes";
import sellersRoutes from "../modules/sellers/sellers.routes";
import sellerReviewRoutes from "../modules/sellers/review.routes";
import eventsRoutes from "../modules/events/events.routes";
import eventExtrasRoutes from "../modules/events/extras.routes";
import { watchEventChanges } from "../modules/events/changeNotice";
import { watchTicketChanges } from "../modules/tickets/priceWatch";
import ordersRoutes from "../modules/orders/orders.routes";
import ticketPdfRoutes from "../modules/orders/ticketPdf.routes";
import transfersRoutes from "../modules/transfers/transfers.routes";
import resaleRoutes from "../modules/resale/resale.routes";
import refundRoutes from "../modules/refunds/refunds.routes";
import paymentsRoutes from "../modules/payments/payments.routes";
import checkinRoutes from "../modules/checkin/checkin.routes";
import doorRoutes from "../modules/door/door.routes";
import offlineRoutes from "../modules/door/offline.routes";
import adminRoutes from "../modules/admin/admin.routes";
import analyticsRoutes from "../modules/admin/analytics.routes";
import financeRoutes from "../modules/finance/finance.routes";
import systemRoutes from "../modules/system/system.routes";
import sitemapRoutes from "../modules/system/sitemap.routes";
import reportRoutes from "../modules/system/report.routes";
import receiptsRoutes from "../modules/orders/receipts.routes";
import engagementRoutes from "../modules/engagement/engagement.routes";
import notificationRoutes from "../modules/engagement/notifications.routes";
import organizersRoutes from "../modules/engagement/organizers.routes";
import contactRoutes from "../modules/engagement/contact.routes";
import taxRoutes from "../modules/tax/tax.routes";
import privacyRoutes from "../modules/privacy/privacy.routes";
import reviewsAdminRoutes from "../modules/reviews/reviewsAdmin.routes";
import sellerDashboardRoutes from "../modules/sellers/dashboard.routes";

const router = Router();

router.use(adminGate); // must stay first, so it runs before any ticket route
router.use(sitemapRoutes); // public: /sitemap.xml
router.use("/auth", authRoutes);
router.use("/users", usersRoutes);
router.use("/sellers/dashboard", sellerDashboardRoutes); // before /sellers, which has its own routes
router.use("/sellers", sellersRoutes);
router.use("/seller-review", sellerReviewRoutes); // application details and messages
router.use("/events/:eventId/extras", eventExtrasRoutes); // manager, sponsors, guide, documents
router.patch("/events/:eventId", watchEventChanges); // tells ticket holders about a new time or venue
router.patch("/events/:eventId/tickets/:ticketId", watchTicketChanges); // records price and quantity changes
router.use("/events", eventsRoutes);
router.use("/orders", ordersRoutes);
router.use("/tickets", ticketPdfRoutes);
router.use("/transfers", transfersRoutes);
router.use("/resale", resaleRoutes);
router.use("/refunds", refundRoutes);
router.use("/payments", paymentsRoutes);
router.use("/checkin", checkinRoutes);
router.use("/door", offlineRoutes); // offline pack and sync
router.use("/door", doorRoutes);
router.use("/admin/reviews", reviewsAdminRoutes); // before /admin, which has its own routes
router.use("/admin/analytics", analyticsRoutes); // before /admin
router.use("/admin", adminRoutes);
router.use("/finance", financeRoutes);
router.use("/system", systemRoutes);
router.use("/receipts", receiptsRoutes);
router.use("/engagement", engagementRoutes);
router.use("/notifications", notificationRoutes);
router.use("/organizers", organizersRoutes);
router.use("/organizers", contactRoutes); // a buyer's question to an organiser
router.use("/reports", reportRoutes); // suspicious events
router.use("/tax", taxRoutes);
router.use("/privacy", privacyRoutes);

export default router;

// ==========================================
// END OF FILE: backend/src/routes/index.ts
// ==========================================