// ==========================================
// FILE: backend/tests/feeds.test.ts
// PURPOSE: The sitemap, the organiser calendar feed and who may sign a photo upload.
// ==========================================
import { beforeEach, describe, expect, it } from "vitest";
import { api, authHeader, createEventWithTicket, createSeller, resetDb } from "./helpers";

beforeEach(async () => {
  await resetDb();
  delete process.env.CLOUDINARY_CLOUD_NAME; // uploads count as not set up, whatever the local .env says
});

describe("sitemap", () => {
  it("lists published and sold-out events, but not drafts", async () => {
    const { profile } = await createSeller();
    const published = await createEventWithTicket({ sellerProfileId: profile.id });
    const soldOut = await createEventWithTicket({ sellerProfileId: profile.id, eventStatus: "SOLD_OUT" });
    const draft = await createEventWithTicket({ sellerProfileId: profile.id, eventStatus: "DRAFT" });

    const res = await api().get("/api/v1/sitemap.xml");

    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toContain("application/xml");
    expect(res.text).toContain(`/events/${published.event.slug}`);
    expect(res.text).toContain(`/events/${soldOut.event.slug}`);
    expect(res.text).not.toContain(draft.event.slug);
  });
});

describe("organiser calendar feed", () => {
  it("returns a calendar with the upcoming event", async () => {
    const { profile } = await createSeller();
    const { event } = await createEventWithTicket({ sellerProfileId: profile.id });

    const res = await api().get(`/api/v1/organizers/${profile.id}/calendar.ics`);

    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toContain("text/calendar");
    expect(res.text).toContain("BEGIN:VCALENDAR\r\n");
    expect(res.text).toContain(`UID:${event.id}@ticket-take-it`);
  });

  it("hides organisers who are not approved", async () => {
    const { profile } = await createSeller("PENDING");

    const res = await api().get(`/api/v1/organizers/${profile.id}/calendar.ics`);

    expect(res.status).toBe(404);
  });
});

describe("photo upload signature", () => {
  it("refuses a seller who does not own the event", async () => {
    const owner = await createSeller();
    const other = await createSeller();
    const { event } = await createEventWithTicket({ sellerProfileId: owner.profile.id });

    const res = await api().post(`/api/v1/events/${event.id}/media/upload-signature`).set(authHeader(other.user));

    expect(res.status).toBe(403);
  });

  it("tells the owner when uploads are not set up", async () => {
    const { user, profile } = await createSeller();
    const { event } = await createEventWithTicket({ sellerProfileId: profile.id });

    const res = await api().post(`/api/v1/events/${event.id}/media/upload-signature`).set(authHeader(user));

    expect(res.status).toBe(400);
  });
});
// ==========================================
// END OF FILE: backend/tests/feeds.test.ts
// ==========================================