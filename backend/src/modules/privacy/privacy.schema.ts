// ==========================================
// FILE: backend/src/modules/privacy/privacy.schema.ts
// PURPOSE: Validates a request to download a copy of a person's own data.
// ==========================================
import { z } from "zod";

// The password is asked for again, so a stolen sign-in on an unlocked phone cannot be used to take everything.
export const exportDataSchema = z.object({ password: z.string().min(1).max(128) });

export type ExportDataInput = z.infer<typeof exportDataSchema>;
// ==========================================
// END OF FILE: backend/src/modules/privacy/privacy.schema.ts
// ==========================================