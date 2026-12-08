import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { startTestContext } from "./helpers/testServer.js";

describe("Bookings, Calendar Timeline & Email Webhook APIs", () => {
  let ctx;
  let token;

  before(async () => {
    ctx = await startTestContext();
    token = await ctx.loginAs();
  });

  after(async () => {
    await ctx.cleanup();
  });

  it("Bookings CRUD, payout computation, OTA online lock & channel sync", async () => {
    const listRes = await ctx
      .request()
      .get("/api/bookings?bookingType=OTA")
      .set("Authorization", `Bearer ${token}`);
    assert.equal(listRes.status, 200);
    assert.ok(listRes.body.data.every((b) => b.bookingType === "OTA"));
    assert.ok(listRes.body.data[0].payout.netPayout > 0);

    // Yup validation rejects checkOut < checkIn
    const invalidBooking = await ctx
      .request()
      .post("/api/bookings")
      .set("Authorization", `Bearer ${token}`)
      .send({
        guestName: "Test Guest",
        roomId: "prop-01-lakeview",
        checkInDate: "2026-12-05",
        checkOutDate: "2026-12-02",
        paymentMethod: "Cash",
      });
    assert.equal(invalidBooking.status, 400);

    const createRes = await ctx
      .request()
      .post("/api/bookings")
      .set("Authorization", `Bearer ${token}`)
      .send({
        guestName: "Kabir Bedi",
        guestPhone: "+91 98200 11223",
        guestEmail: "kabir@example.com",
        roomId: "prop-01-lakeview",
        roomNumber: "105",
        checkInDate: "2026-12-04",
        checkOutDate: "2026-12-06",
        guestsCount: 2,
        paymentMethod: "Cash",
      });
    assert.equal(createRes.status, 201);
    const walkInId = createRes.body.data.id;
    assert.equal(createRes.body.data.icalUid, `RESORTIA-${walkInId}`);

    const getRes = await ctx
      .request()
      .get(`/api/bookings/${walkInId}`)
      .set("Authorization", `Bearer ${token}`);
    assert.equal(getRes.status, 200);
    assert.equal(getRes.body.data.guestName, "Kabir Bedi");

    // Attempting to change an OTA booking's paymentMethod to Cash preserves Online lock
    const otaPatch = await ctx
      .request()
      .patch("/api/bookings/RES-2042")
      .set("Authorization", `Bearer ${token}`)
      .send({ paymentMethod: "Cash", status: "Checked in" });
    assert.equal(otaPatch.status, 200);
    assert.equal(otaPatch.body.data.paymentMethod, "Online");
    assert.equal(otaPatch.body.data.status, "Checked in");

    const syncOtaRes = await ctx
      .request()
      .post("/api/bookings/sync-ota")
      .set("Authorization", `Bearer ${token}`);
    assert.equal(syncOtaRes.status, 200);
    assert.equal(syncOtaRes.body.data.syncedBooking.source, "Airbnb");

    const delRes = await ctx
      .request()
      .delete(`/api/bookings/${walkInId}`)
      .set("Authorization", `Bearer ${token}`);
    assert.equal(delRes.status, 200);

    const missingGet = await ctx
      .request()
      .get(`/api/bookings/${walkInId}`)
      .set("Authorization", `Bearer ${token}`);
    assert.equal(missingGet.status, 404);
  });

  it("GET /api/calendar/availability validates query via Yup and returns timeline", async () => {
    const badCal = await ctx
      .request()
      .get("/api/calendar/availability?startDate=29-11-2026&days=90")
      .set("Authorization", `Bearer ${token}`);
    assert.equal(badCal.status, 400);

    const okCal = await ctx
      .request()
      .get("/api/calendar/availability?startDate=2026-11-28&days=7")
      .set("Authorization", `Bearer ${token}`);
    assert.equal(okCal.status, 200);
    assert.equal(okCal.body.data.dailyAvailability.length, 7);
    assert.equal(okCal.body.data.categories.length, 4);
  });

  it("POST /api/webhooks/ota-email parses Booking.com confirmation, Airbnb amendment, cancellations & unknown emails", async () => {
    const badEmail = await ctx
      .request()
      .post("/api/webhooks/ota-email")
      .send({ from: "noreply@booking.com" });
    assert.equal(badEmail.status, 400);

    // Booking.com with masked phone -> Needs Guest Info
    const bdcRes = await ctx
      .request()
      .post("/api/webhooks/ota-email")
      .send({
        from: "noreply@booking.com",
        subject: "New booking! Booking number: BDC-918273",
        text: "Guest name: Aditya Rao\nRoom 102\nCheck-in: 2026-12-08\nCheck-out: 2026-12-10\nTotal: ₹29,000",
      });
    assert.equal(bdcRes.status, 201);
    assert.equal(bdcRes.body.data.action, "CREATED");
    assert.equal(bdcRes.body.data.booking.needsGuestInfo, true);
    assert.equal(bdcRes.body.data.booking.otaReference, "BDC-918273");

    // Airbnb amendment to existing RES-2043 AIR-441092
    const airRes = await ctx
      .request()
      .post("/api/webhooks/ota-email")
      .send({
        from: "automated@airbnb.com",
        subject: "Reservation amended - AIR-441092",
        text: "Guest: Elena Rostova\nCheck-in: 2026-11-28\nCheck-out: 2026-12-01\nConfirmation code: AIR-441092",
      });
    assert.equal(airRes.status, 200);
    assert.equal(airRes.body.data.action, "UPDATED");
    assert.equal(airRes.body.data.booking.checkOutDate, "2026-12-01");

    // Cancel BDC-918273
    const cancelRes = await ctx
      .request()
      .post("/api/webhooks/ota-email")
      .send({
        from: "noreply@booking.com",
        subject: "Cancelled booking number: BDC-918273",
        text: "Booking number: BDC-918273 was cancelled.",
      });
    assert.equal(cancelRes.status, 200);
    assert.equal(cancelRes.body.data.action, "CANCELLED");
    assert.equal(cancelRes.body.data.booking.status, "Cancelled");

    // Unknown template -> Needs Review queue
    const unknownRes = await ctx
      .request()
      .post("/api/webhooks/ota-email")
      .send({
        from: "partner@customtravel.example",
        subject: "Manual voucher",
        text: "Custom unstructured PDF voucher note",
      });
    assert.equal(unknownRes.status, 201);
    assert.equal(unknownRes.body.data.booking.reviewStatus, "Needs Review");
  });
});
