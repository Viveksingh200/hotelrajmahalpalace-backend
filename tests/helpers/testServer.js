import fs from "node:fs";
import path from "node:path";
import request from "supertest";
import { MongoMemoryServer } from "mongodb-memory-server";
import { env } from "../../src/config/env.js";
import { connectDatabase, disconnectDatabase } from "../../src/config/database.js";
import { seedDatabase } from "../../src/seed/seedData.js";
import { createApp } from "../../src/app.js";

function findLocalMongodBinary() {
  const mongoRoot = "C:\\Program Files\\MongoDB\\Server";
  if (!fs.existsSync(mongoRoot)) return null;

  try {
    const versions = fs
      .readdirSync(mongoRoot)
      .sort()
      .reverse();
    for (const version of versions) {
      const candidate = path.join(mongoRoot, version, "bin", "mongod.exe");
      if (fs.existsSync(candidate)) {
        return candidate;
      }
    }
  } catch {
    return null;
  }
  return null;
}

export async function startTestContext() {
  let mongoServer = null;
  const externalUri =
    process.env.TEST_MONGODB_URI ||
    (process.env.USE_REAL_MONGODB === "true" ? env.mongodbUri : "");
  let mongoUri = externalUri;

  if (!mongoUri) {
    const systemBinary = findLocalMongodBinary();
    mongoServer = await MongoMemoryServer.create(
      systemBinary ? { binary: { systemBinary } } : undefined
    );
    mongoUri = mongoServer.getUri();
  }

  try {
    await connectDatabase(mongoUri);
    await seedDatabase({ force: true });
  } catch (error) {
    await disconnectDatabase();
    if (mongoServer) {
      await mongoServer.stop();
    }
    throw error;
  }

  const { app } = createApp();

  async function loginAs(
    email = "aarav@resortia.in",
    password = "resortia123"
  ) {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email, password });
    return res.body?.data?.token || "";
  }

  async function cleanup() {
    await disconnectDatabase();
    if (mongoServer) {
      await mongoServer.stop();
    }
  }

  return { app, request: () => request(app), loginAs, resetSeed: () => seedDatabase({ force: true }), cleanup };
}
