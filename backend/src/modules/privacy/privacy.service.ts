// ==========================================
// FILE: backend/src/modules/privacy/privacy.service.ts
// PURPOSE: Builds a copy of everything the platform holds about one person, so they can download it (Kenya's Data Protection Act gives this right).
// ==========================================
import { prisma } from "../../config/database";
import { ApiError } from "../../utils/ApiError";
import { verifyPassword } from "../../utils/password";

// Generous, but never unbounded.
const LIMIT = 2000;

// What is left out on purpose, and told to the person in the file itself.
const NOTES = [
  "This file holds the personal data Ticket Take It keeps about you.",
  "Secrets are left out so the file is safe to keep: your password, sign-in tokens, two-factor secret and recovery codes, and the QR codes of your tickets.",
  "Other people's details are left out. For tickets you received from someone, their name and email are not included.",
  "Records that must be kept by law, such as payments, stay on file after an account is deleted, but no longer show who you are.",
  "Organiser records (earnings, payouts and VAT reports) can be downloaded from the Earnings and Tax pages.",
];

export async function buildExport(userId: string, password: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      fullName: true,
      phone: true,
      role: true,
      isActive: true,
      emailVerified: true,
      termsAcceptedAt: true,
      notifyReminders: true,
      notifyNewEvents: true,
      twoFactorEnabled: true,
      createdAt: true,
      passwordHash: true,
      sellerProfile: {
        select: {
          businessName: true,
          businessEmail: true,
          businessPhone: true,
          status: true,
          approvedAt: true,
          payoutMethod: true,
          kraPin: true,
          vatRegistered: true,
          vatRateBps: true,
          createdAt: true,
        },
      },
    },
  });
  if (!user || !user.isActive) throw ApiError.unauthorized("Account not found or disabled");

  // 400, not 401: a wrong password here must not look like an expired session to the app.
  if (!(await verifyPassword(password, user.passwordHash))) throw ApiError.badRequest("Your password is incorrect");

  const { passwordHash: _passwordHash, sellerProfile, ...account } = user;
  void _passwordHash;

  const [orders, tickets, refundRequests, transfersSent, transfersReceived, resaleSelling, resaleBuying, favorites, follows, reviews, waitlist, events, sessions] =
    await Promise.all([
      prisma.order.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
        take: LIMIT,
        select: {
          reference: true,
          status: true,
          currency: true,
          totalCents: true,
          discountCents: true,
          createdAt: true,
          paidAt: true,
          refundedAt: true,
          isComp: true,
          isResale: true,
          items: {
            select: {
              quantity: true,
              unitPriceCents: true,
              subtotalCents: true,
              vatCents: true,
              ticketType: { select: { name: true, event: { select: { title: true, startsAt: true } } } },
            },
          },
          payments: { select: { provider: true, status: true, amountCents: true, currency: true, createdAt: true } },
        },
      }),
      prisma.ticket.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
        take: LIMIT,
        select: {
          status: true,
          usedAt: true,
          createdAt: true,
          transferCount: true,
          ticketType: { select: { name: true } },
          event: { select: { title: true, startsAt: true, venue: true, city: true } },
          order: { select: { reference: true } },
        },
      }),
      prisma.refundRequest.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
        take: LIMIT,
        select: {
          reason: true,
          status: true,
          decisionNote: true,
          createdAt: true,
          decidedAt: true,
          event: { select: { title: true } },
          order: { select: { reference: true } },
        },
      }),
      // Tickets you sent: the address you typed is your own entry, so it is included.
      prisma.ticketTransfer.findMany({
        where: { fromUserId: userId },
        orderBy: { createdAt: "desc" },
        take: LIMIT,
        select: { toEmail: true, status: true, message: true, createdAt: true, respondedAt: true, ticket: { select: { event: { select: { title: true } } } } },
      }),
      // Tickets sent to you: only what happened, never who sent them.
      prisma.ticketTransfer.findMany({
        where: { OR: [{ toUserId: userId }, { toEmail: user.email.toLowerCase() }] },
        orderBy: { createdAt: "desc" },
        take: LIMIT,
        select: { status: true, createdAt: true, respondedAt: true, ticket: { select: { event: { select: { title: true } } } } },
      }),
      prisma.resaleListing.findMany({
        where: { sellerId: userId },
        orderBy: { createdAt: "desc" },
        take: LIMIT,
        select: { priceCents: true, currency: true, status: true, createdAt: true, soldAt: true, payoutStatus: true, event: { select: { title: true } } },
      }),
      prisma.resaleListing.findMany({
        where: { buyerId: userId },
        orderBy: { createdAt: "desc" },
        take: LIMIT,
        select: { priceCents: true, currency: true, status: true, createdAt: true, soldAt: true, event: { select: { title: true } } },
      }),
      prisma.favorite.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: LIMIT, select: { createdAt: true, event: { select: { title: true } } } }),
      prisma.follow.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: LIMIT, select: { createdAt: true, seller: { select: { businessName: true } } } }),
      prisma.eventReview.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
        take: LIMIT,
        select: { rating: true, comment: true, createdAt: true, event: { select: { title: true } } },
      }),
      prisma.waitlistEntry.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
        take: LIMIT,
        select: { quantity: true, status: true, createdAt: true, event: { select: { title: true } } },
      }),
      // Events an organiser created.
      sellerProfile
        ? prisma.event.findMany({
            where: { seller: { userId } },
            orderBy: { createdAt: "desc" },
            take: LIMIT,
            select: { title: true, status: true, startsAt: true, endsAt: true, venue: true, city: true, createdAt: true },
          })
        : Promise.resolve([]),
      // Where the account is signed in right now. The tokens themselves are never shown.
      prisma.refreshToken.findMany({
        where: { userId, revokedAt: null, expiresAt: { gt: new Date() } },
        orderBy: { createdAt: "desc" },
        take: 50,
        select: { userAgent: true, ip: true, createdAt: true },
      }),
    ]);

  return {
    generatedAt: new Date().toISOString(),
    notes: NOTES,
    account,
    organiser: sellerProfile ? { ...sellerProfile, events } : null,
    orders,
    tickets,
    refundRequests,
    transfersSent,
    transfersReceived,
    resale: { selling: resaleSelling, buying: resaleBuying },
    favourites: favorites.map((f) => ({ event: f.event.title, savedAt: f.createdAt })),
    following: follows.map((f) => ({ organiser: f.seller.businessName, since: f.createdAt })),
    reviews,
    waitlist,
    signedInDevices: sessions,
  };
}
// ==========================================
// END OF FILE: backend/src/modules/privacy/privacy.service.ts
// ==========================================