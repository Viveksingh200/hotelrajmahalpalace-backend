import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { startTestContext } from "./helpers/testServer.js";

describe("Property, Rooms & iCal Bridge APIs", () => {
  let ctx;
  let token;

  before(async () => {
    ctx = await startTestContext();
    token = await ctx.loginAs();
  });

  after(async () => {
    await ctx.cleanup();
  });

  it("GET & PATCH /api/property and PATCH /api/property/sync-config validate & persist", async () => {
    const getRes = await ctx
      .request()
      .get("/api/property")
      .set("Authorization", `Bearer ${token}`);
    assert.equal(getRes.status, 200);
    assert.equal(getRes.body.data.id, "PROP-01");

    const badPatch = await ctx
      .request()
      .patch("/api/property")
      .set("Authorization", `Bearer ${token}`)
      .send({ email: "invalid-email", gstRate: 99 });
    assert.equal(badPatch.status, 400);

    const patchRes = await ctx
      .request()
      .patch("/api/property")
      .set("Authorization", `Bearer ${token}`)
      .send({ name: "Resortia Palace Retreat", gstRate: 18 });
    assert.equal(patchRes.status, 200);
    assert.equal(patchRes.body.data.gstRate, 18);
    assert.equal(patchRes.body.data.shortName, "Resortia Palace");

    const badSync = await ctx
      .request()
      .patch("/api/property/sync-config")
      .set("Authorization", `Bearer ${token}`)
      .send({ syncConfig: { icalPollIntervalMin: 1 } });
    assert.equal(badSync.status, 400);

    const okSync = await ctx
      .request()
      .patch("/api/property/sync-config")
      .set("Authorization", `Bearer ${token}`)
      .send({
        syncConfig: { holdLastRoomBuffer: true, icalPollIntervalMin: 10 },
        channelCommissions: { Airbnb: 5 },
      });
    assert.equal(okSync.status, 200);
    assert.equal(okSync.body.data.syncConfig.holdLastRoomBuffer, true);
    assert.equal(okSync.body.data.channelCommissions.Airbnb, 5);
  });

  it("Room categories CRUD: validates over-allocation, marks OTA price sync, deletes safely", async () => {
    const listRes = await ctx
      .request()
      .get("/api/rooms")
      .set("Authorization", `Bearer ${token}`);
    assert.equal(listRes.status, 200);
    assert.equal(listRes.body.data.categories.length, 4);

    // Over-allocation check via Yup
    const badCreate = await ctx
      .request()
      .post("/api/rooms/categories")
      .set("Authorization", `Bearer ${token}`)
      .send({
        name: "Invalid Villa",
        nightlyRate: 15000,
        total: 2,
        occupied: 2,
        maintenance: 1,
      });
    assert.equal(badCreate.status, 400);

    const createRes = await ctx
      .request()
      .post("/api/rooms/categories")
      .set("Authorization", `Bearer ${token}`)
      .send({
        name: "Treehouse Deck",
        sampleRoomNumber: "501",
        nightlyRate: 18500,
        total: 2,
        occupied: 0,
        maintenance: 0,
        reserved: 0,
      });
    assert.equal(createRes.status, 201);
    const createdId = createRes.body.data.id;
    assert.equal(createRes.body.data.units.length, 2);

    // Price edit marks OTA rate pending sync
    const patchCat = await ctx
      .request()
      .patch(`/api/rooms/categories/${createdId}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ nightlyRate: 19900 });
    assert.equal(patchCat.status, 200);
    assert.equal(patchCat.body.data.otaRatePendingSync, true);

    const syncedCat = await ctx
      .request()
      .post(`/api/rooms/categories/${createdId}/mark-ota-synced`)
      .set("Authorization", `Bearer ${token}`);
    assert.equal(syncedCat.status, 200);
    assert.equal(syncedCat.body.data.otaRatePendingSync, false);

    const delRes = await ctx
      .request()
      .delete(`/api/rooms/categories/${createdId}`)
      .set("Authorization", `Bearer ${token}`);
    assert.equal(delRes.status, 200);
    assert.equal(delRes.body.data.deletedId, createdId);
  });

  it("1-to-1 Room units, public .ics export, and inbound .ics echo-loop protection", async () => {
    const roomsRes = await ctx
      .request()
      .get("/api/rooms")
      .set("Authorization", `Bearer ${token}`);
    const lakeview = roomsRes.body.data.categories.find(
      (c) => c.id === "prop-01-lakeview"
    );
    const room104 = lakeview.units.find((u) => u.roomNumber === "104");
    assert.ok(room104);
    assert.match(room104.exportIcalUrl, /^https?:\/\/.+\/api\/ical\/prop-01\/.+\.ics$/);
    assert.equal(room104.exportIcalUrl.includes("crm.resortia.in"), false);

    // Bad URL rejected by Yup
    const badUnitPatch = await ctx
      .request()
      .patch(`/api/rooms/categories/${lakeview.id}/units/${room104.id}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ icalFeeds: { bookingCom: "ftp://bad-protocol" } });
    assert.equal(badUnitPatch.status, 400);

    const goodUnitPatch = await ctx
      .request()
      .patch(`/api/rooms/categories/${lakeview.id}/units/${room104.id}`)
      .set("Authorization", `Bearer ${token}`)
      .send({
        icalFeeds: {
          bookingCom: "https://admin.booking.com/hotel/ical/room-104.ics",
        },
      });
    assert.equal(goodUnitPatch.status, 200);
    assert.equal(goodUnitPatch.body.data.syncStatus, "Healthy");

    // Public .ics feed works at BOTH /api/ical/:unitId.ics and /api/ical/:propertyId/:unitId.ics
    const icsRes = await ctx.request().get(`/api/ical/${room104.id}.ics`);
    assert.equal(icsRes.status, 200);
    assert.match(icsRes.headers["content-type"], /text\/calendar/);
    assert.match(icsRes.text, /BEGIN:VCALENDAR/);
    assert.match(icsRes.text, /RESORTIA-RES-2041/);

    const scopedIcsRes = await ctx.request().get(`/api/ical/prop-01/${room104.id}.ics`);
    assert.equal(scopedIcsRes.status, 200);
    assert.match(scopedIcsRes.headers["content-type"], /text\/calendar/);
    assert.match(scopedIcsRes.text, /RESORTIA-RES-2041/);

    // Invalid .ics body missing VCALENDAR returns 400
    const badInbound = await ctx
      .request()
      .post(`/api/rooms/categories/${lakeview.id}/units/${room104.id}/sync-ical`)
      .set("Authorization", `Bearer ${token}`)
      .send({ icsContent: "NOT A CALENDAR", source: "Booking.com" });
    assert.equal(badInbound.status, 400);

    // Valid inbound .ics skips RESORTIA-* echo UID & imports genuine external OTA event
    const inboundPayload = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "BEGIN:VEVENT",
      "UID:RESORTIA-RES-2041",
      "DTSTART;VALUE=DATE:20261128",
      "DTEND;VALUE=DATE:20261201",
      "SUMMARY:Echoed Walk-in",
      "END:VEVENT",
      "BEGIN:VEVENT",
      "UID:bdc-ext-9001@booking.com",
      "DTSTART;VALUE=DATE:20261210",
      "DTEND;VALUE=DATE:20261212",
      "SUMMARY:CLOSED - Booking.com",
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n");

    const goodInbound = await ctx
      .request()
      .post(`/api/rooms/categories/${lakeview.id}/units/${room104.id}/sync-ical`)
      .set("Authorization", `Bearer ${token}`)
      .send({ icsContent: inboundPayload, source: "Booking.com" });
    assert.equal(goodInbound.status, 200);
    assert.equal(goodInbound.body.data.importedCount, 1);
    assert.deepEqual(goodInbound.body.data.skippedEchoUids, ["RESORTIA-RES-2041"]);
    assert.equal(goodInbound.body.data.createdBookings[0].needsGuestInfo, true);
  });
});
