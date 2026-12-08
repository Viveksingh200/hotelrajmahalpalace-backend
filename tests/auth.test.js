import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { startTestContext } from "./helpers/testServer.js";

describe("Health, Auth & Dashboard APIs", () => {
  let ctx;

  before(async () => {
    ctx = await startTestContext();
  });

  after(async () => {
    await ctx.cleanup();
  });

  it("GET /api/health returns healthy status", async () => {
    const res = await ctx.request().get("/api/health");
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.status, "healthy");
  });

  it("allows CORS requests from the deployed Vercel frontend origin", async () => {
    const vercelOrigin = "https://resort-admin-dashboard-frontend.vercel.app";
    const res = await ctx
      .request()
      .get("/api/health")
      .set("Origin", vercelOrigin);
    assert.equal(res.status, 200);
    assert.equal(res.headers["access-control-allow-origin"], vercelOrigin);
    assert.equal(res.headers["access-control-allow-credentials"], "true");
  });

  it("returns 404 JSON for unknown routes", async () => {
    const res = await ctx.request().get("/api/nonexistent-endpoint");
    assert.equal(res.status, 404);
    assert.equal(res.body.success, false);
  });

  it("POST /api/auth/login validates inputs with Yup (400)", async () => {
    const res = await ctx.request().post("/api/auth/login").send({
      email: "not-an-email",
      password: "123",
    });
    assert.equal(res.status, 400);
    assert.equal(res.body.success, false);
    assert.ok(res.body.errors.email);
    assert.ok(res.body.errors.password);
  });

  it("POST /api/auth/login rejects invalid credentials (401)", async () => {
    const res = await ctx.request().post("/api/auth/login").send({
      email: "aarav@resortia.in",
      password: "wrong-password",
    });
    assert.equal(res.status, 401);
    assert.equal(res.body.success, false);
  });

  it("POST /api/auth/login & GET /api/auth/me authenticate properly", async () => {
    const loginRes = await ctx.request().post("/api/auth/login").send({
      email: "aarav@resortia.in",
      password: "resortia123",
    });
    assert.equal(loginRes.status, 200);
    assert.ok(loginRes.body.data.token);
    assert.equal(loginRes.body.data.user.email, "aarav@resortia.in");
    assert.equal(loginRes.body.data.user.passwordHash, undefined);

    const unauthMe = await ctx.request().get("/api/auth/me");
    assert.equal(unauthMe.status, 401);

    const meRes = await ctx
      .request()
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${loginRes.body.data.token}`);
    assert.equal(meRes.status, 200);
    assert.equal(meRes.body.data.id, "USR-001");
  });

  it("POST /api/auth/register creates new staff user and rejects duplicate email", async () => {
    const createRes = await ctx.request().post("/api/auth/register").send({
      name: "Meera Nair",
      email: "meera@resortia.in",
      password: "password123",
      role: "Front Desk",
    });
    assert.equal(createRes.status, 201);
    assert.equal(createRes.body.data.initials, "MN");

    const dupRes = await ctx.request().post("/api/auth/register").send({
      name: "Meera Duplicate",
      email: "meera@resortia.in",
      password: "password123",
      role: "Front Desk",
    });
    assert.equal(dupRes.status, 409);
  });

  it("POST /api/auth/forgot-password validates email with Yup", async () => {
    const badRes = await ctx
      .request()
      .post("/api/auth/forgot-password")
      .send({ email: "bad" });
    assert.equal(badRes.status, 400);

    const okRes = await ctx
      .request()
      .post("/api/auth/forgot-password")
      .send({ email: "aarav@resortia.in" });
    assert.equal(okRes.status, 200);
    assert.equal(okRes.body.data.accepted, true);
  });

  it("GET /api/dashboard/overview requires auth and returns live overview", async () => {
    const unauth = await ctx.request().get("/api/dashboard/overview");
    assert.equal(unauth.status, 401);

    const token = await ctx.loginAs();
    const res = await ctx
      .request()
      .get("/api/dashboard/overview")
      .set("Authorization", `Bearer ${token}`);
    assert.equal(res.status, 200);
    assert.equal(res.body.data.occupancy.totalRooms, 30);
    assert.ok(res.body.data.counts.bookings >= 5);
    assert.ok(Array.isArray(res.body.data.recentBookings));
  });
});
