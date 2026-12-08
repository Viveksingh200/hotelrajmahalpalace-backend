import mongoose from "mongoose";

function resolveConnectOptions(uri) {
  try {
    const parsed = new URL(String(uri).replace(/^mongodb(\+srv)?:/, "https:"));
    const pathDb = parsed.pathname.replace(/^\/+|\/+$/g, "");
    return pathDb ? {} : { dbName: "resortia_crm" };
  } catch {
    return {};
  }
}

export async function connectDatabase(uri) {
  mongoose.set("strictQuery", true);
  await mongoose.connect(uri, resolveConnectOptions(uri));
  return mongoose.connection;
}

export async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}
