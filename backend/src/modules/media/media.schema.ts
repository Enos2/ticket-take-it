// ==========================================
// FILE: backend/src/modules/media/media.schema.ts
// PURPOSE: Validates adding and ordering gallery items.
// ==========================================
import { z } from "zod";
import { isSafeImageUrl, parseVideoUrl } from "./media.rules";

export const MAX_MEDIA_PER_EVENT = 20;

const caption = z
  .string()
  .trim()
  .max(200, "A caption can be at most 200 characters")
  .optional()
  .transform((c) => (c ? c : undefined));

export const addMediaSchema = z
  .object({
    kind: z.enum(["IMAGE", "VIDEO"]),
    url: z.string().trim().url().max(2048),
    caption,
  })
  .superRefine((d, ctx) => {
    if (d.kind === "IMAGE" && !isSafeImageUrl(d.url)) {
      ctx.addIssue({ code: "custom", path: ["url"], message: "Use an https link to a picture" });
    }
    if (d.kind === "VIDEO" && parseVideoUrl(d.url) === null) {
      ctx.addIssue({ code: "custom", path: ["url"], message: "Only YouTube and Vimeo links are supported" });
    }
  });

export const reorderMediaSchema = z.object({
  ids: z.array(z.string().min(1).max(64)).min(1).max(MAX_MEDIA_PER_EVENT),
});

export const mediaEventParamSchema = z.object({ eventId: z.string().min(1).max(64) });
export const mediaParamSchema = z.object({ eventId: z.string().min(1).max(64), mediaId: z.string().min(1).max(64) });

export type AddMediaInput = z.infer<typeof addMediaSchema>;
// ==========================================
// END OF FILE: backend/src/modules/media/media.schema.ts
// ==========================================