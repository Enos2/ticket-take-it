// ==========================================
// FILE: frontend/src/lib/security.ts
// PURPOSE: Types for two-factor sign-in and the list of signed-in devices.
// ==========================================

export interface TwoFactorStatus {
  enabled: boolean;
  recoveryCodesLeft: number;
}

// What the app needs to show while two-factor is being set up.
export interface TwoFactorSetup {
  secret: string; // to type into the app by hand
  otpauthUrl: string;
  qrDataUrl: string; // the QR code as a picture
}

export interface DeviceSession {
  id: string;
  device: string; // for example "Chrome on Windows"
  ip: string | null;
  lastActiveAt: string;
  current: boolean;
}
// ==========================================
// END OF FILE: frontend/src/lib/security.ts
// ==========================================