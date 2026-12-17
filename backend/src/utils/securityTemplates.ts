// ==========================================
// FILE: backend/src/utils/securityTemplates.ts
// PURPOSE: Emails about account security: a temporary lock, and two-factor being turned on or off.
// ==========================================
import { appLink, button, esc, layout, para, small } from "./emailTemplates";
import type { RenderedEmail } from "./emailTemplates";

export function accountLockedEmail(name: string, minutes: number): RenderedEmail {
  const url = appLink("/forgot-password");
  return {
    subject: "Your account was locked for a short time",
    html: layout(
      "Too many failed sign-in attempts",
      para(`Hi ${esc(name)}, someone entered the wrong password or code several times, so we locked sign-in to your account for ${minutes} minutes.`) +
        para("If that was you, wait and try again. If it was not, reset your password now so nobody else can get in.") +
        button(url, "Reset my password") +
        small("You do not need to do anything else. The lock lifts by itself.")
    ),
    text: `Hi ${name},\n\nSomeone entered the wrong password or code several times, so we locked sign-in to your account for ${minutes} minutes.\n\nIf it was not you, reset your password now: ${url}`,
  };
}

export function twoFactorChangedEmail(name: string, enabled: boolean): RenderedEmail {
  const url = appLink("/forgot-password");
  const what = enabled ? "turned on" : "turned off";
  return {
    subject: `Two-factor sign-in was ${what}`,
    html: layout(
      `Two-factor sign-in ${what}`,
      para(`Hi ${esc(name)}, two-factor authentication was just ${what} on your account.`) +
        para("If you did this, nothing more is needed. If you did not, reset your password straight away and turn two-factor back on.") +
        button(url, "Reset my password")
    ),
    text: `Hi ${name},\n\nTwo-factor authentication was just ${what} on your account.\n\nIf you did not do this, reset your password straight away: ${url}`,
  };
}
// ==========================================
// END OF FILE: backend/src/utils/securityTemplates.ts
// ==========================================