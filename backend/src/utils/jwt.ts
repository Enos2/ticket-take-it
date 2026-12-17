// ==========================================
// FILE: backend/src/utils/jwt.ts
// PURPOSE: Creating and verifying JSON Web Tokens.
// ==========================================
import jwt, { SignOptions } from "jsonwebtoken";
import { env } from "../config/env";
import { Role } from "@prisma/client";

export interface AccessTokenPayload {
  sub: string;
  email: string;
  role: Role;
}

// Pin the algorithm so tokens signed any other way are rejected.
const ALGORITHM = "HS256" as const;

export function signAccessToken(payload: AccessTokenPayload): string {
  const options: SignOptions = {
    algorithm: ALGORITHM,
    expiresIn: env.JWT_ACCESS_EXPIRES as SignOptions["expiresIn"],
  };
  return jwt.sign(
    { sub: payload.sub, email: payload.email, role: payload.role },
    env.JWT_ACCESS_SECRET,
    options
  );
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET, { algorithms: [ALGORITHM] });

  if (typeof decoded === "string" || !decoded.sub || !decoded.email || !decoded.role) {
    throw new Error("Malformed token payload");
  }

  return {
    sub: decoded.sub,
    email: decoded.email as string,
    role: decoded.role as Role,
  };
}

// ---- two-factor sign-in ----

// After the password is right but before the code is entered. It proves only that step one passed, and it cannot be used as an access token:
// it is signed with another secret and carries no email or role.
const CHALLENGE_PURPOSE = "2fa-challenge";
const CHALLENGE_MINUTES = 5;

export function signChallengeToken(userId: string): string {
  return jwt.sign({ sub: userId, purpose: CHALLENGE_PURPOSE }, env.JWT_REFRESH_SECRET, {
    algorithm: ALGORITHM,
    expiresIn: `${CHALLENGE_MINUTES}m`,
  });
}

// Returns the user id, or null when the token is wrong, expired or for something else.
export function verifyChallengeToken(token: string): string | null {
  try {
    const decoded = jwt.verify(token, env.JWT_REFRESH_SECRET, { algorithms: [ALGORITHM] });
    if (typeof decoded === "string" || decoded.purpose !== CHALLENGE_PURPOSE || !decoded.sub) return null;
    return decoded.sub;
  } catch {
    return null;
  }
}
// ==========================================
// END OF FILE: backend/src/utils/jwt.ts
// ==========================================