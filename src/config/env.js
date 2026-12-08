import dotenv from "dotenv";

dotenv.config();

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || "development",
  mongodbUri:
    process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/resortia_crm",
  jwtSecret:
    process.env.JWT_SECRET || "resortia-dev-secret-change-in-production",
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "7d",
  corsOrigin:
    process.env.CORS_ORIGIN ||
    "http://localhost:3000,https://resort-admin-dashboard-frontend.vercel.app",
  publicBaseUrl: (
    process.env.PUBLIC_BASE_URL ||
    process.env.RENDER_EXTERNAL_URL ||
    ""
  ).replace(/\/+$/, ""),
  autoSeed: process.env.AUTO_SEED !== "false",
};
