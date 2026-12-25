// ==========================================
// FILE: backend/src/modules/media/media.upload.ts
// PURPOSE: Signs a direct-to-Cloudinary photo upload for someone who manages the event.
// ==========================================
import { createHash } from "crypto";
import { Request, Response, NextFunction } from "express";
import { ApiError } from "../../utils/ApiError";
import { parse } from "../../utils/parse";
import { getManagedEvent } from "../events/event.access";
import { mediaEventParamSchema } from "./media.schema";

export async function signUpload(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw ApiError.unauthorized();
    const { eventId } = parse(mediaEventParamSchema, req.params);
    await getManagedEvent(req.user.sub, req.user.role, eventId);

    const { CLOUDINARY_CLOUD_NAME: cloud, CLOUDINARY_API_KEY: apiKey, CLOUDINARY_API_SECRET: secret } = process.env;
    if (!cloud || !apiKey || !secret) throw ApiError.badRequest("Photo uploads are not set up yet. Paste a link instead.");

    // Signed fields must be listed in alphabetical order.
    const fields = {
      allowed_formats: "jpg,png,webp",
      folder: `tti/events/${eventId}`,
      timestamp: String(Math.floor(Date.now() / 1000)),
    };
    const toSign = Object.entries(fields).map(([k, v]) => `${k}=${v}`).join("&");
    const signature = createHash("sha1").update(toSign + secret).digest("hex");

    res.json({
      success: true,
      data: {
        uploadUrl: `https://api.cloudinary.com/v1_1/${cloud}/image/upload`,
        fields: { ...fields, api_key: apiKey, signature },
      },
    });
  } catch (err) {
    next(err);
  }
}
// ==========================================
// END OF FILE: backend/src/modules/media/media.upload.ts
// ==========================================