// ==========================================
// FILE: backend/src/modules/auth/sessions.service.ts
// PURPOSE: The devices a person is signed in on, and signing one or all the others out.
// ==========================================
import { createHash } from "crypto";
import { prisma } from "../../config/database";
import { ApiError } from "../../utils/ApiError";
import { describeDevice } from "./security.rules";

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

const stillActive = (userId: string) => ({ userId, revokedAt: null, expiresAt: { gt: new Date() } });

// Each refresh swaps the token for a new one, so what is listed is the newest token of each device. `lastActiveAt` is when it was issued.
// `currentRefreshToken` marks the device the person is using right now.
export async function listSessions(userId: string, currentRefreshToken?: string) {
  const currentHash = currentRefreshToken ? hashToken(currentRefreshToken) : null;
  const rows = await prisma.refreshToken.findMany({
    where: stillActive(userId),
    orderBy: { createdAt: "desc" },
    take: 50,
    select: { id: true, token: true, userAgent: true, ip: true, createdAt: true },
  });

  return rows.map((r) => ({
    id: r.id,
    device: describeDevice(r.userAgent),
    ip: r.ip,
    lastActiveAt: r.createdAt,
    current: currentHash !== null && r.token === currentHash,
  }));
}

// Signed-out sessions are deleted, not marked revoked. A revoked token that comes back is treated as stolen and ends
// every session (see refresh), so a signed-out device trying again would also sign out the person who removed it.
export async function revokeSession(userId: string, sessionId: string) {
  const removed = await prisma.refreshToken.deleteMany({ where: { id: sessionId, userId, revokedAt: null } });
  if (removed.count === 0) throw ApiError.notFound("Session not found");
}

// Signs out every device except the one holding `keepRefreshToken`. Returns how many were signed out.
export async function revokeOtherSessions(userId: string, keepRefreshToken: string): Promise<number> {
  const keepHash = hashToken(keepRefreshToken);
  const mine = await prisma.refreshToken.findFirst({ where: { token: keepHash, userId, revokedAt: null }, select: { id: true } });
  if (!mine) throw ApiError.badRequest("This device's session was not found. Sign in again");

  const removed = await prisma.refreshToken.deleteMany({ where: { userId, revokedAt: null, id: { not: mine.id } } });
  return removed.count;
}
// ==========================================
// END OF FILE: backend/src/modules/auth/sessions.service.ts
// ==========================================