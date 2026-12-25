// ==========================================
// FILE: frontend/src/lib/emailTypo.ts
// PURPOSE: Spots common misspellings of email providers and suggests the right one.
// ==========================================
const FIXES: Record<string, string> = {
  "gmial.com": "gmail.com",
  "gmai.com": "gmail.com",
  "gmal.com": "gmail.com",
  "gmail.co": "gmail.com",
  "gmail.con": "gmail.com",
  "gnail.com": "gmail.com",
  "yaho.com": "yahoo.com",
  "yahoo.con": "yahoo.com",
  "hotmial.com": "hotmail.com",
  "hotmail.con": "hotmail.com",
  "outlok.com": "outlook.com",
  "outlook.con": "outlook.com",
};

export function suggestEmail(email: string): string | null {
  const [name, domain, extra] = email.trim().split("@");
  if (!name || !domain || extra !== undefined) return null;
  const fixed = FIXES[domain.toLowerCase()];
  return fixed ? `${name}@${fixed}` : null;
}
// ==========================================
// END OF FILE: frontend/src/lib/emailTypo.ts
// ==========================================