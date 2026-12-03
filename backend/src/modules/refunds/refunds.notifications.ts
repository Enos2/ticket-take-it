// ==========================================
// FILE: backend/src/modules/refunds/refunds.notifications.ts
// PURPOSE: Loads the data and sends the emails for refund requests.
// ==========================================
import { prisma } from "../../config/database";
import { sendEmail } from "../../utils/email";
import { refundDeclinedEmail, refundRequestedEmail } from "../../utils/refundTemplates";

// Tells the organiser a buyer asked for a refund. Safe to call from a background task.
export async function notifyRefundRequested(requestId: string) {
  const request = await prisma.refundRequest.findUnique({
    where: { id: requestId },
    select: {
      reason: true,
      status: true,
      order: { select: { reference: true } },
      user: { select: { fullName: true } },
      event: { select: { id: true, title: true, seller: { select: { businessEmail: true } } } },
    },
  });
  if (!request || request.status !== "PENDING") return;

  await sendEmail({
    to: request.event.seller.businessEmail,
    ...refundRequestedEmail({
      eventTitle: request.event.title,
      buyerName: request.user.fullName,
      reference: request.order.reference,
      reason: request.reason,
      eventId: request.event.id,
    }),
  });
}

// Tells the buyer the organiser declined.
export async function notifyRefundDeclined(requestId: string) {
  const request = await prisma.refundRequest.findUnique({
    where: { id: requestId },
    select: {
      status: true,
      decisionNote: true,
      order: { select: { reference: true } },
      user: { select: { email: true, fullName: true } },
      event: { select: { title: true } },
    },
  });
  if (!request || request.status !== "DECLINED") return;

  await sendEmail({
    to: request.user.email,
    ...refundDeclinedEmail({
      name: request.user.fullName,
      eventTitle: request.event.title,
      reference: request.order.reference,
      note: request.decisionNote,
    }),
  });
}
// ==========================================
// END OF FILE: backend/src/modules/refunds/refunds.notifications.ts
// ==========================================