// ==========================================
// FILE: backend/src/modules/media/media.service.ts
// PURPOSE: The photo and video gallery of an event: public viewing, and organisers adding, removing and ordering items.
// ==========================================
import { Role } from "@prisma/client";
import { prisma } from "../../config/database";
import { ApiError } from "../../utils/ApiError";
import { getManagedEvent } from "../events/event.access";
import { parseVideoUrl } from "./media.rules";
import { AddMediaInput, MAX_MEDIA_PER_EVENT } from "./media.schema";

const PUBLIC_STATUSES = ["PUBLISHED", "SOLD_OUT", "COMPLETED"] as const;

const mediaSelect = { id: true, kind: true, url: true, videoProvider: true, videoId: true, caption: true, sortOrder: true } as const;
const inOrder = [{ sortOrder: "asc" }, { createdAt: "asc" }, { id: "asc" }] as const;

// The gallery of an event people can see.
export async function listPublicMedia(eventId: string) {
  const event = await prisma.event.findFirst({ where: { id: eventId, status: { in: [...PUBLIC_STATUSES] } }, select: { id: true } });
  if (!event) throw ApiError.notFound("Event not found");
  return await prisma.eventMedia.findMany({ where: { eventId }, orderBy: [...inOrder], select: mediaSelect });
}

// The organiser's view. It works for a draft too, so the gallery can be ready before the event goes live.
export async function listManagedMedia(userId: string, role: Role, eventId: string) {
  await getManagedEvent(userId, role, eventId);
  return await prisma.eventMedia.findMany({ where: { eventId }, orderBy: [...inOrder], select: mediaSelect });
}

export async function addMedia(userId: string, role: Role, eventId: string, input: AddMediaInput) {
  await getManagedEvent(userId, role, eventId);

  const existing = await prisma.eventMedia.aggregate({ where: { eventId }, _count: { _all: true }, _max: { sortOrder: true } });
  if (existing._count._all >= MAX_MEDIA_PER_EVENT) {
    throw ApiError.badRequest(`A gallery can hold at most ${MAX_MEDIA_PER_EVENT} items. Remove one first`);
  }

  const video = input.kind === "VIDEO" ? parseVideoUrl(input.url) : null;
  if (input.kind === "VIDEO" && !video) throw ApiError.badRequest("Only YouTube and Vimeo links are supported");

  return await prisma.eventMedia.create({
    data: {
      eventId,
      kind: input.kind,
      url: input.url,
      videoProvider: video?.provider ?? null,
      videoId: video?.videoId ?? null,
      caption: input.caption ?? null,
      sortOrder: (existing._max.sortOrder ?? -1) + 1,
    },
    select: mediaSelect,
  });
}

export async function removeMedia(userId: string, role: Role, eventId: string, mediaId: string) {
  await getManagedEvent(userId, role, eventId);
  const removed = await prisma.eventMedia.deleteMany({ where: { id: mediaId, eventId } });
  if (removed.count === 0) throw ApiError.notFound("Gallery item not found");
}

// Saves a new order. The list must name every item of the event exactly once.
export async function reorderMedia(userId: string, role: Role, eventId: string, ids: string[]) {
  await getManagedEvent(userId, role, eventId);

  const current = await prisma.eventMedia.findMany({ where: { eventId }, select: { id: true } });
  const unique = new Set(ids);
  if (unique.size !== ids.length || ids.length !== current.length || current.some((m) => !unique.has(m.id))) {
    throw ApiError.badRequest("The new order must list every item of the gallery exactly once");
  }

  await prisma.$transaction(ids.map((id, index) => prisma.eventMedia.update({ where: { id }, data: { sortOrder: index } })));
}
// ==========================================
// END OF FILE: backend/src/modules/media/media.service.ts
// ==========================================