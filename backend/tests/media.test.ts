// ==========================================
// FILE: backend/tests/media.test.ts
// PURPOSE: Event gallery: understanding video and picture links, organiser permissions, limits, ordering, and public viewing.
// ==========================================
import { beforeEach, describe, expect, it } from "vitest";
import { prisma } from "../src/config/database";
import { isSafeImageUrl, parseVideoUrl } from "../src/modules/media/media.rules";
import { api, authHeader, createEventWithTicket, createSeller, createUser, resetDb } from "./helpers";

beforeEach(resetDb);

async function setup() {
  const seller = await createSeller();
  const { event } = await createEventWithTicket({ sellerProfileId: seller.profile.id, quantity: 10 });
  return { seller, event };
}

const base = (eventId: string) => `/api/v1/events/${eventId}/media`;
const IMG = "https://images.example.com/photo.jpg";
const YT = "https://www.youtube.com/watch?v=dQw4w9WgXcQ";

describe("link rules", () => {
  it("understands the usual YouTube and Vimeo links", () => {
    const yt = { provider: "youtube", videoId: "dQw4w9WgXcQ" };
    expect(parseVideoUrl("https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=10s")).toEqual(yt);
    expect(parseVideoUrl("https://youtu.be/dQw4w9WgXcQ")).toEqual(yt);
    expect(parseVideoUrl("https://youtube.com/shorts/dQw4w9WgXcQ")).toEqual(yt);
    expect(parseVideoUrl("https://www.youtube.com/embed/dQw4w9WgXcQ")).toEqual(yt);
    expect(parseVideoUrl("https://vimeo.com/123456789")).toEqual({ provider: "vimeo", videoId: "123456789" });
    expect(parseVideoUrl("https://player.vimeo.com/video/123456789")).toEqual({ provider: "vimeo", videoId: "123456789" });
  });

  it("refuses other sites, plain http, and ids that could carry anything else", () => {
    expect(parseVideoUrl("https://evil.example.com/watch?v=dQw4w9WgXcQ")).toBeNull();
    expect(parseVideoUrl("http://www.youtube.com/watch?v=dQw4w9WgXcQ")).toBeNull();
    expect(parseVideoUrl('https://www.youtube.com/watch?v=abc"onload="x')).toBeNull();
    expect(parseVideoUrl("https://youtube.com.evil.com/watch?v=dQw4w9WgXcQ")).toBeNull();
    expect(parseVideoUrl("not a link")).toBeNull();
  });

  it("only accepts picture links that are plain https addresses", () => {
    expect(isSafeImageUrl(IMG)).toBe(true);
    expect(isSafeImageUrl("http://images.example.com/a.jpg")).toBe(false);
    expect(isSafeImageUrl("https://user:pass@images.example.com/a.jpg")).toBe(false);
    expect(isSafeImageUrl("https://localhost/a.jpg")).toBe(false);
    expect(isSafeImageUrl("https://192.168.1.5/a.jpg")).toBe(false);
    expect(isSafeImageUrl("https://[::1]/a.jpg")).toBe(false);
  });
});

describe("managing the gallery", () => {
  it("lets the organiser add a photo and a video, in order", async () => {
    const { seller, event } = await setup();
    const photo = await api().post(base(event.id)).set(authHeader(seller.user)).send({ kind: "IMAGE", url: IMG, caption: "  The stage  " });
    expect(photo.status).toBe(201);
    expect(photo.body.data.caption).toBe("The stage");

    const video = await api().post(base(event.id)).set(authHeader(seller.user)).send({ kind: "VIDEO", url: YT });
    expect(video.status).toBe(201);
    expect(video.body.data).toMatchObject({ videoProvider: "youtube", videoId: "dQw4w9WgXcQ" });

    const list = await api().get(`${base(event.id)}/manage`).set(authHeader(seller.user));
    expect(list.body.data.map((m: { kind: string }) => m.kind)).toEqual(["IMAGE", "VIDEO"]);
  });

  it("refuses a video from another site and a picture over plain http", async () => {
    const { seller, event } = await setup();
    const a = await api().post(base(event.id)).set(authHeader(seller.user)).send({ kind: "VIDEO", url: "https://example.com/video.mp4" });
    const b = await api().post(base(event.id)).set(authHeader(seller.user)).send({ kind: "IMAGE", url: "http://images.example.com/a.jpg" });
    expect(a.status).toBe(400);
    expect(b.status).toBe(400);
  });

  it("stops at 20 items", async () => {
    const { seller, event } = await setup();
    await prisma.eventMedia.createMany({
      data: Array.from({ length: 20 }, (_, i) => ({ eventId: event.id, kind: "IMAGE" as const, url: `${IMG}?n=${i}`, sortOrder: i })),
    });
    const res = await api().post(base(event.id)).set(authHeader(seller.user)).send({ kind: "IMAGE", url: IMG });
    expect(res.status).toBe(400);
  });

  it("keeps other organisers and buyers out", async () => {
    const { event } = await setup();
    const other = await createSeller();
    const buyer = await createUser("USER");
    const body = { kind: "IMAGE", url: IMG };
    expect((await api().post(base(event.id)).set(authHeader(other.user)).send(body)).status).toBe(403);
    expect((await api().post(base(event.id)).set(authHeader(buyer)).send(body)).status).toBe(403);
    expect((await api().post(base(event.id)).send(body)).status).toBe(401);
  });

  it("saves a new order, and refuses an order that leaves an item out", async () => {
    const { seller, event } = await setup();
    const ids: string[] = [];
    for (const n of [1, 2, 3]) {
      const res = await api().post(base(event.id)).set(authHeader(seller.user)).send({ kind: "IMAGE", url: `${IMG}?n=${n}` });
      ids.push(res.body.data.id);
    }

    const bad = await api().put(`${base(event.id)}/order`).set(authHeader(seller.user)).send({ ids: [ids[0], ids[1]] });
    expect(bad.status).toBe(400);

    const ok = await api().put(`${base(event.id)}/order`).set(authHeader(seller.user)).send({ ids: [ids[2], ids[0], ids[1]] });
    expect(ok.status).toBe(200);
    const list = await api().get(`${base(event.id)}/manage`).set(authHeader(seller.user));
    expect(list.body.data.map((m: { id: string }) => m.id)).toEqual([ids[2], ids[0], ids[1]]);
  });

  it("removes an item", async () => {
    const { seller, event } = await setup();
    const added = await api().post(base(event.id)).set(authHeader(seller.user)).send({ kind: "IMAGE", url: IMG });
    expect((await api().delete(`${base(event.id)}/${added.body.data.id}`).set(authHeader(seller.user))).status).toBe(200);
    expect((await api().delete(`${base(event.id)}/${added.body.data.id}`).set(authHeader(seller.user))).status).toBe(404);
  });
});

describe("viewing the gallery", () => {
  it("is public for a live event, and closed for a draft", async () => {
    const { seller, event } = await setup();
    await api().post(base(event.id)).set(authHeader(seller.user)).send({ kind: "IMAGE", url: IMG });

    const open = await api().get(base(event.id));
    expect(open.status).toBe(200);
    expect(open.body.data).toHaveLength(1);

    await prisma.event.update({ where: { id: event.id }, data: { status: "DRAFT" } });
    expect((await api().get(base(event.id))).status).toBe(404);
  });
});
// ==========================================
// END OF FILE: backend/tests/media.test.ts
// ==========================================