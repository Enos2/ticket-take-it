# Ticket Take It API

Responses are `{ success, data }`. Signed-in calls send `Authorization: Bearer <token>`.
"Access" is read from the route file; check the file if unsure. Request bodies are in the module's `*.schema.ts`.

| Method | Path | Access | File |
|---|---|---|---|
| GET | /api/v1/admin/analytics | ADMIN | backend/src/modules/admin/analytics.routes.ts |
| GET | /api/v1/admin/analytics/reconciliation | ADMIN | backend/src/modules/admin/reconciliation.routes.ts |
| GET | /api/v1/admin/events | ADMIN | backend/src/modules/admin/admin.routes.ts |
| POST | /api/v1/admin/events/:id/approve | ADMIN | backend/src/modules/admin/admin.routes.ts |
| POST | /api/v1/admin/events/:id/refund-orders | ADMIN | backend/src/modules/admin/admin.routes.ts |
| POST | /api/v1/admin/events/:id/reject | ADMIN | backend/src/modules/admin/admin.routes.ts |
| POST | /api/v1/admin/events/:id/restore | ADMIN | backend/src/modules/admin/admin.routes.ts |
| POST | /api/v1/admin/events/:id/takedown | ADMIN | backend/src/modules/admin/admin.routes.ts |
| GET | /api/v1/admin/orders | ADMIN | backend/src/modules/admin/admin.routes.ts |
| POST | /api/v1/admin/orders/:id/refund | ADMIN | backend/src/modules/admin/admin.routes.ts |
| POST | /api/v1/admin/payments/:id/resolve-refund | ADMIN | backend/src/modules/admin/admin.routes.ts |
| POST | /api/v1/admin/payments/:id/retry-refund | ADMIN | backend/src/modules/admin/admin.routes.ts |
| GET | /api/v1/admin/payments/needs-refund | ADMIN | backend/src/modules/admin/admin.routes.ts |
| GET | /api/v1/admin/reviews | ADMIN | backend/src/modules/reviews/reviewsAdmin.routes.ts |
| GET | /api/v1/admin/sellers | ADMIN | backend/src/modules/admin/admin.routes.ts |
| PATCH | /api/v1/admin/sellers/:id/status | ADMIN | backend/src/modules/admin/admin.routes.ts |
| GET | /api/v1/admin/stats | ADMIN | backend/src/modules/admin/admin.routes.ts |
| GET | /api/v1/admin/users | ADMIN | backend/src/modules/admin/admin.routes.ts |
| PATCH | /api/v1/admin/users/:id/status | ADMIN | backend/src/modules/admin/admin.routes.ts |
| POST | /api/v1/auth/2fa/disable | signed in | backend/src/modules/auth/auth.routes.ts |
| POST | /api/v1/auth/2fa/enable | signed in | backend/src/modules/auth/auth.routes.ts |
| POST | /api/v1/auth/2fa/recovery-codes | signed in | backend/src/modules/auth/auth.routes.ts |
| POST | /api/v1/auth/2fa/setup | signed in | backend/src/modules/auth/auth.routes.ts |
| GET | /api/v1/auth/2fa/status | signed in | backend/src/modules/auth/auth.routes.ts |
| POST | /api/v1/auth/change-password | signed in | backend/src/modules/auth/auth.routes.ts |
| POST | /api/v1/auth/forgot-password | public | backend/src/modules/auth/auth.routes.ts |
| POST | /api/v1/auth/login | public | backend/src/modules/auth/auth.routes.ts |
| POST | /api/v1/auth/login/2fa | public | backend/src/modules/auth/auth.routes.ts |
| POST | /api/v1/auth/logout | public | backend/src/modules/auth/auth.routes.ts |
| POST | /api/v1/auth/refresh | public | backend/src/modules/auth/auth.routes.ts |
| POST | /api/v1/auth/register | public | backend/src/modules/auth/auth.routes.ts |
| POST | /api/v1/auth/resend-verification | signed in | backend/src/modules/auth/auth.routes.ts |
| POST | /api/v1/auth/reset-password | public | backend/src/modules/auth/auth.routes.ts |
| DELETE | /api/v1/auth/sessions/:sessionId | signed in | backend/src/modules/auth/auth.routes.ts |
| POST | /api/v1/auth/sessions/list | signed in | backend/src/modules/auth/auth.routes.ts |
| POST | /api/v1/auth/sessions/revoke-others | signed in | backend/src/modules/auth/auth.routes.ts |
| POST | /api/v1/auth/verify-email | public | backend/src/modules/auth/auth.routes.ts |
| POST | /api/v1/checkin | signed in | backend/src/modules/checkin/checkin.routes.ts |
| GET | /api/v1/door/events | signed in | backend/src/modules/door/door.routes.ts |
| GET | /api/v1/door/events/:eventId/gates | signed in | backend/src/modules/door/door.routes.ts |
| POST | /api/v1/door/events/:eventId/gates | signed in | backend/src/modules/door/door.routes.ts |
| DELETE | /api/v1/door/events/:eventId/gates/:gateId | signed in | backend/src/modules/door/door.routes.ts |
| GET | /api/v1/door/events/:eventId/live | signed in | backend/src/modules/door/door.routes.ts |
| GET | /api/v1/door/events/:eventId/offline-pack | signed in | backend/src/modules/door/offline.routes.ts |
| GET | /api/v1/door/events/:eventId/offline-scans | signed in | backend/src/modules/door/offline.routes.ts |
| GET | /api/v1/door/staff | signed in | backend/src/modules/door/door.routes.ts |
| POST | /api/v1/door/staff | signed in | backend/src/modules/door/door.routes.ts |
| DELETE | /api/v1/door/staff/:id | signed in | backend/src/modules/door/door.routes.ts |
| POST | /api/v1/door/sync | signed in | backend/src/modules/door/offline.routes.ts |
| GET | /api/v1/engagement/favorites | signed in | backend/src/modules/engagement/engagement.routes.ts |
| DELETE | /api/v1/engagement/favorites/:eventId | signed in | backend/src/modules/engagement/engagement.routes.ts |
| POST | /api/v1/engagement/favorites/:eventId | signed in | backend/src/modules/engagement/engagement.routes.ts |
| GET | /api/v1/engagement/favorites/ids | signed in | backend/src/modules/engagement/engagement.routes.ts |
| GET | /api/v1/engagement/follows | signed in | backend/src/modules/engagement/engagement.routes.ts |
| DELETE | /api/v1/engagement/follows/:sellerId | signed in | backend/src/modules/engagement/engagement.routes.ts |
| POST | /api/v1/engagement/follows/:sellerId | signed in | backend/src/modules/engagement/engagement.routes.ts |
| GET | /api/v1/engagement/follows/ids | signed in | backend/src/modules/engagement/engagement.routes.ts |
| GET | /api/v1/engagement/preferences | signed in | backend/src/modules/engagement/engagement.routes.ts |
| PATCH | /api/v1/engagement/preferences | signed in | backend/src/modules/engagement/engagement.routes.ts |
| GET | /api/v1/events | public | backend/src/modules/events/events.routes.ts |
| POST | /api/v1/events | SELLER, ADMIN | backend/src/modules/events/events.routes.ts |
| DELETE | /api/v1/events/:eventId | SELLER, ADMIN | backend/src/modules/events/events.routes.ts |
| PATCH | /api/v1/events/:eventId | SELLER, ADMIN | backend/src/modules/events/events.routes.ts |
| GET | /api/v1/events/:eventId/analytics | SELLER, ADMIN | backend/src/modules/analytics/analytics.routes.ts |
| POST | /api/v1/events/:eventId/cancel | SELLER, ADMIN | backend/src/modules/events/events.routes.ts |
| GET | /api/v1/events/:eventId/comps | SELLER, ADMIN | backend/src/modules/events/comps.routes.ts |
| POST | /api/v1/events/:eventId/comps | SELLER, ADMIN | backend/src/modules/events/comps.routes.ts |
| DELETE | /api/v1/events/:eventId/comps/:ticketId | SELLER, ADMIN | backend/src/modules/events/comps.routes.ts |
| POST | /api/v1/events/:eventId/duplicate | SELLER, ADMIN | backend/src/modules/events/events.routes.ts |
| GET | /api/v1/events/:eventId/extras | SELLER, ADMIN | backend/src/modules/events/extras.routes.ts |
| PUT | /api/v1/events/:eventId/extras/contact | SELLER, ADMIN | backend/src/modules/events/extras.routes.ts |
| POST | /api/v1/events/:eventId/extras/documents | SELLER, ADMIN | backend/src/modules/events/extras.routes.ts |
| DELETE | /api/v1/events/:eventId/extras/documents/:itemId | SELLER, ADMIN | backend/src/modules/events/extras.routes.ts |
| GET | /api/v1/events/:eventId/extras/documents/:itemId | SELLER, ADMIN | backend/src/modules/events/extras.routes.ts |
| PATCH | /api/v1/events/:eventId/extras/documents/:itemId | ADMIN | backend/src/modules/events/extras.routes.ts |
| GET | /api/v1/events/:eventId/extras/guide | public | backend/src/modules/events/extras.routes.ts |
| PUT | /api/v1/events/:eventId/extras/guide | SELLER, ADMIN | backend/src/modules/events/extras.routes.ts |
| GET | /api/v1/events/:eventId/extras/promoters | SELLER, ADMIN | backend/src/modules/events/extras.routes.ts |
| GET | /api/v1/events/:eventId/extras/sponsors | public | backend/src/modules/events/extras.routes.ts |
| POST | /api/v1/events/:eventId/extras/sponsors | SELLER, ADMIN | backend/src/modules/events/extras.routes.ts |
| DELETE | /api/v1/events/:eventId/extras/sponsors/:itemId | SELLER, ADMIN | backend/src/modules/events/extras.routes.ts |
| GET | /api/v1/events/:eventId/media | public | backend/src/modules/media/media.routes.ts |
| POST | /api/v1/events/:eventId/media | SELLER, ADMIN | backend/src/modules/media/media.routes.ts |
| DELETE | /api/v1/events/:eventId/media/:mediaId | SELLER, ADMIN | backend/src/modules/media/media.routes.ts |
| GET | /api/v1/events/:eventId/media/manage | SELLER, ADMIN | backend/src/modules/media/media.routes.ts |
| PUT | /api/v1/events/:eventId/media/order | SELLER, ADMIN | backend/src/modules/media/media.routes.ts |
| POST | /api/v1/events/:eventId/media/upload-signature | SELLER, ADMIN | backend/src/modules/media/media.routes.ts |
| GET | /api/v1/events/:eventId/messages | SELLER, ADMIN | backend/src/modules/messages/messages.routes.ts |
| POST | /api/v1/events/:eventId/messages | SELLER, ADMIN | backend/src/modules/messages/messages.routes.ts |
| GET | /api/v1/events/:eventId/messages/audience | SELLER, ADMIN | backend/src/modules/messages/messages.routes.ts |
| GET | /api/v1/events/:eventId/promos | SELLER, ADMIN | backend/src/modules/promos/promo.routes.ts |
| POST | /api/v1/events/:eventId/promos | SELLER, ADMIN | backend/src/modules/promos/promo.routes.ts |
| DELETE | /api/v1/events/:eventId/promos/:promoId | SELLER, ADMIN | backend/src/modules/promos/promo.routes.ts |
| PATCH | /api/v1/events/:eventId/promos/:promoId | SELLER, ADMIN | backend/src/modules/promos/promo.routes.ts |
| POST | /api/v1/events/:eventId/promos/check | signed in | backend/src/modules/promos/promo.routes.ts |
| POST | /api/v1/events/:eventId/publish | SELLER, ADMIN | backend/src/modules/events/events.routes.ts |
| DELETE | /api/v1/events/:eventId/reviews | signed in | backend/src/modules/reviews/reviews.routes.ts |
| GET | /api/v1/events/:eventId/reviews | public | backend/src/modules/reviews/reviews.routes.ts |
| PUT | /api/v1/events/:eventId/reviews | signed in | backend/src/modules/reviews/reviews.routes.ts |
| PATCH | /api/v1/events/:eventId/reviews/:reviewId | ADMIN | backend/src/modules/reviews/reviews.routes.ts |
| GET | /api/v1/events/:eventId/reviews/mine | signed in | backend/src/modules/reviews/reviews.routes.ts |
| DELETE | /api/v1/events/:eventId/seating | SELLER, ADMIN | backend/src/modules/seating/seating.routes.ts |
| GET | /api/v1/events/:eventId/seating | SELLER, ADMIN | backend/src/modules/seating/seating.routes.ts |
| PUT | /api/v1/events/:eventId/seating | SELLER, ADMIN | backend/src/modules/seating/seating.routes.ts |
| POST | /api/v1/events/:eventId/seating/block | SELLER, ADMIN | backend/src/modules/seating/seating.routes.ts |
| POST | /api/v1/events/:eventId/seating/give | SELLER, ADMIN | backend/src/modules/seating/seating.routes.ts |
| GET | /api/v1/events/:eventId/seating/map | public | backend/src/modules/seating/seating.routes.ts |
| POST | /api/v1/events/:eventId/submit | SELLER, ADMIN | backend/src/modules/events/events.routes.ts |
| GET | /api/v1/events/:eventId/tickets | public | backend/src/modules/tickets/tickets.routes.ts |
| POST | /api/v1/events/:eventId/tickets | SELLER, ADMIN | backend/src/modules/tickets/tickets.routes.ts |
| DELETE | /api/v1/events/:eventId/tickets/:ticketId | SELLER, ADMIN | backend/src/modules/tickets/tickets.routes.ts |
| PATCH | /api/v1/events/:eventId/tickets/:ticketId | SELLER, ADMIN | backend/src/modules/tickets/tickets.routes.ts |
| POST | /api/v1/events/:eventId/unpublish | SELLER, ADMIN | backend/src/modules/events/events.routes.ts |
| GET | /api/v1/events/:eventId/waitlist | SELLER, ADMIN | backend/src/modules/waitlist/waitlist.routes.ts |
| POST | /api/v1/events/:eventId/waitlist | signed in | backend/src/modules/waitlist/waitlist.routes.ts |
| DELETE | /api/v1/events/:eventId/waitlist/:entryId | signed in | backend/src/modules/waitlist/waitlist.routes.ts |
| GET | /api/v1/events/:eventId/waitlist/mine | signed in | backend/src/modules/waitlist/waitlist.routes.ts |
| POST | /api/v1/events/:eventId/withdraw | SELLER, ADMIN | backend/src/modules/events/events.routes.ts |
| GET | /api/v1/events/:slug | public | backend/src/modules/events/events.routes.ts |
| GET | /api/v1/events/:slug/similar | public | backend/src/modules/events/events.routes.ts |
| GET | /api/v1/events/filters | public | backend/src/modules/events/events.routes.ts |
| GET | /api/v1/events/lookup | public | backend/src/modules/events/events.routes.ts |
| GET | /api/v1/events/recommended | signed in | backend/src/modules/events/events.routes.ts |
| GET | /api/v1/events/trending | public | backend/src/modules/events/events.routes.ts |
| GET | /api/v1/finance/admin/balances | ADMIN | backend/src/modules/finance/finance.routes.ts |
| GET | /api/v1/finance/admin/payouts | ADMIN | backend/src/modules/finance/finance.routes.ts |
| POST | /api/v1/finance/admin/payouts | ADMIN | backend/src/modules/finance/finance.routes.ts |
| PATCH | /api/v1/finance/admin/sellers/:id/fee | ADMIN | backend/src/modules/finance/finance.routes.ts |
| GET | /api/v1/finance/earnings | SELLER | backend/src/modules/finance/finance.routes.ts |
| GET | /api/v1/finance/ledger | SELLER | backend/src/modules/finance/finance.routes.ts |
| PATCH | /api/v1/finance/payout-details | SELLER | backend/src/modules/finance/finance.routes.ts |
| GET | /api/v1/finance/payouts | SELLER | backend/src/modules/finance/finance.routes.ts |
| GET | /api/v1/notifications | signed in | backend/src/modules/engagement/notifications.routes.ts |
| POST | /api/v1/orders | signed in | backend/src/modules/orders/orders.routes.ts |
| GET | /api/v1/orders/:orderId | signed in | backend/src/modules/orders/orders.routes.ts |
| POST | /api/v1/orders/:orderId/cancel | signed in | backend/src/modules/orders/orders.routes.ts |
| GET | /api/v1/orders/my-orders | signed in | backend/src/modules/orders/orders.routes.ts |
| GET | /api/v1/orders/my-tickets | signed in | backend/src/modules/orders/orders.routes.ts |
| GET | /api/v1/organizers/:id | public | backend/src/modules/engagement/organizers.routes.ts |
| GET | /api/v1/organizers/:id/calendar.ics | public | backend/src/modules/engagement/organizers.routes.ts |
| POST | /api/v1/organizers/:id/contact | signed in | backend/src/modules/engagement/contact.routes.ts |
| POST | /api/v1/payments/callbacks/paystack | public | backend/src/modules/payments/payments.routes.ts |
| POST | /api/v1/payments/callbacks/stk/:secret | public | backend/src/modules/payments/payments.routes.ts |
| POST | /api/v1/payments/callbacks/stripe | public | backend/src/modules/payments/payments.routes.ts |
| POST | /api/v1/payments/initialize/:orderId | signed in | backend/src/modules/payments/payments.routes.ts |
| GET | /api/v1/payments/methods | public | backend/src/modules/payments/payments.routes.ts |
| GET | /api/v1/payments/status/:orderId | signed in | backend/src/modules/payments/payments.routes.ts |
| POST | /api/v1/payments/webhook | public | backend/src/modules/payments/payments.routes.ts |
| POST | /api/v1/privacy/export | signed in | backend/src/modules/privacy/privacy.routes.ts |
| GET | /api/v1/receipts/:orderId | signed in | backend/src/modules/orders/receipts.routes.ts |
| GET | /api/v1/refunds/events/:eventId | SELLER, ADMIN | backend/src/modules/refunds/refunds.routes.ts |
| PUT | /api/v1/refunds/events/:eventId/settings | SELLER, ADMIN | backend/src/modules/refunds/refunds.routes.ts |
| GET | /api/v1/refunds/mine | signed in | backend/src/modules/refunds/refunds.routes.ts |
| GET | /api/v1/refunds/orders/:orderId | signed in | backend/src/modules/refunds/refunds.routes.ts |
| POST | /api/v1/refunds/orders/:orderId/request | signed in | backend/src/modules/refunds/refunds.routes.ts |
| DELETE | /api/v1/refunds/requests/:requestId | signed in | backend/src/modules/refunds/refunds.routes.ts |
| POST | /api/v1/refunds/requests/:requestId/decision | SELLER, ADMIN | backend/src/modules/refunds/refunds.routes.ts |
| POST | /api/v1/reports/event | signed in | backend/src/modules/system/report.routes.ts |
| POST | /api/v1/resale/admin/listings/:listingId/paid | ADMIN | backend/src/modules/resale/resale.routes.ts |
| GET | /api/v1/resale/admin/owed | ADMIN | backend/src/modules/resale/resale.routes.ts |
| GET | /api/v1/resale/events/:eventId | public | backend/src/modules/resale/resale.routes.ts |
| GET | /api/v1/resale/events/:eventId/settings | SELLER, ADMIN | backend/src/modules/resale/resale.routes.ts |
| PUT | /api/v1/resale/events/:eventId/settings | SELLER, ADMIN | backend/src/modules/resale/resale.routes.ts |
| POST | /api/v1/resale/listings | signed in | backend/src/modules/resale/resale.routes.ts |
| DELETE | /api/v1/resale/listings/:listingId | signed in | backend/src/modules/resale/resale.routes.ts |
| POST | /api/v1/resale/listings/:listingId/buy | signed in | backend/src/modules/resale/resale.routes.ts |
| GET | /api/v1/resale/mine | signed in | backend/src/modules/resale/resale.routes.ts |
| GET | /api/v1/seller-review/:sellerId | ADMIN | backend/src/modules/sellers/review.routes.ts |
| POST | /api/v1/seller-review/:sellerId | ADMIN | backend/src/modules/sellers/review.routes.ts |
| GET | /api/v1/seller-review/mine | signed in | backend/src/modules/sellers/review.routes.ts |
| POST | /api/v1/seller-review/mine | signed in | backend/src/modules/sellers/review.routes.ts |
| GET | /api/v1/sellers/dashboard | SELLER | backend/src/modules/sellers/dashboard.routes.ts |
| GET | /api/v1/sellers/events | SELLER | backend/src/modules/sellers/sellers.routes.ts |
| GET | /api/v1/sellers/events/:eventId | SELLER, ADMIN | backend/src/modules/sellers/sellers.routes.ts |
| GET | /api/v1/sellers/events/:eventId/attendees | SELLER, ADMIN | backend/src/modules/sellers/sellers.routes.ts |
| GET | /api/v1/sellers/events/:eventId/summary | SELLER, ADMIN | backend/src/modules/sellers/sellers.routes.ts |
| GET | /api/v1/sellers/me | signed in | backend/src/modules/sellers/sellers.routes.ts |
| POST | /api/v1/sellers/onboard | signed in | backend/src/modules/sellers/sellers.routes.ts |
| GET | /api/v1/sellers/orders | SELLER, ADMIN | backend/src/modules/sellers/sellers.routes.ts |
| GET | /api/v1/sitemap.xml | public | backend/src/modules/system/sitemap.routes.ts |
| GET | /api/v1/system/audit | ADMIN | backend/src/modules/system/system.routes.ts |
| POST | /api/v1/system/client-error | public | backend/src/modules/system/system.routes.ts |
| POST | /api/v1/system/emails/:id/retry | ADMIN | backend/src/modules/system/system.routes.ts |
| GET | /api/v1/system/health | ADMIN | backend/src/modules/system/system.routes.ts |
| GET | /api/v1/tax/report | SELLER | backend/src/modules/tax/tax.routes.ts |
| GET | /api/v1/tax/report.csv | SELLER | backend/src/modules/tax/tax.routes.ts |
| GET | /api/v1/tax/settings | SELLER | backend/src/modules/tax/tax.routes.ts |
| PUT | /api/v1/tax/settings | SELLER | backend/src/modules/tax/tax.routes.ts |
| GET | /api/v1/tickets/:ticketId/pdf | signed in | backend/src/modules/orders/ticketPdf.routes.ts |
| GET | /api/v1/tickets/order/:orderId/pdf | signed in | backend/src/modules/orders/ticketPdf.routes.ts |
| GET | /api/v1/transfers | signed in | backend/src/modules/transfers/transfers.routes.ts |
| POST | /api/v1/transfers | signed in | backend/src/modules/transfers/transfers.routes.ts |
| POST | /api/v1/transfers/:transferId/accept | signed in | backend/src/modules/transfers/transfers.routes.ts |
| POST | /api/v1/transfers/:transferId/cancel | signed in | backend/src/modules/transfers/transfers.routes.ts |
| POST | /api/v1/transfers/:transferId/decline | signed in | backend/src/modules/transfers/transfers.routes.ts |
| GET | /api/v1/users/me | signed in | backend/src/modules/users/users.routes.ts |
| PATCH | /api/v1/users/me | signed in | backend/src/modules/users/users.routes.ts |
| POST | /api/v1/users/me/delete | signed in | backend/src/modules/users/users.routes.ts |
