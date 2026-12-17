// ==========================================
// FILE: backend/src/utils/secretBox.ts
// PURPOSE: Encrypts small secrets (such as a two-factor secret) before they are stored, so a copy of the database alone is not enough to use them.
// ==========================================
import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from "crypto";
import { env } from "../config/env";

// The key comes from JWT_REFRESH_SECRET. Changing that secret makes stored two-factor secrets unreadable, and those people would have to set two-factor up again.
const key = () => Buffer.from(hkdfSync("sha256", env.JWT_REFRESH_SECRET, "ticket-take-it", "stored-secrets-v1", 32));

export function encryptSecret(plain: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(), iv);
  const data = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  return ["v1", iv.toString("base64url"), cipher.getAuthTag().toString("base64url"), data.toString("base64url")].join(".");
}

// Throws if the text was changed or was not made by encryptSecret.
export function decryptSecret(stored: string): string {
  const [version, iv, tag, data] = stored.split(".");
  if (version !== "v1" || !iv || !tag || !data) throw new Error("Unreadable secret");
  const decipher = createDecipheriv("aes-256-gcm", key(), Buffer.from(iv, "base64url"));
  decipher.setAuthTag(Buffer.from(tag, "base64url"));
  return Buffer.concat([decipher.update(Buffer.from(data, "base64url")), decipher.final()]).toString("utf8");
}
// ==========================================
// END OF FILE: backend/src/utils/secretBox.ts
// ==========================================