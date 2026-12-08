import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import { env } from "./config/env.js";
import { createContainer } from "./container.js";
import { createApiRouter } from "./routes/index.js";
import { errorHandler, notFoundHandler } from "./core/middleware/errorHandler.js";

export function createApp(options = {}) {
  const container = options.container || createContainer();
  const app = express();

  app.set("trust proxy", 1);
  app.use(helmet());

  const normalizeOrigin = (value) => String(value || "").trim().replace(/\/+$/, "");

  const allowedOrigins = String(env.corsOrigin || "")
    .split(",")
    .map(normalizeOrigin)
    .filter(Boolean);

  app.use(
    cors({
      origin(origin, callback) {
        const normalizedOrigin = normalizeOrigin(origin);
        if (
          !normalizedOrigin ||
          allowedOrigins.length === 0 ||
          allowedOrigins.includes("*") ||
          allowedOrigins.includes(normalizedOrigin)
        ) {
          return callback(null, true);
        }
        return callback(null, false);
      },
      credentials: true,
    })
  );

  if (env.nodeEnv !== "test") {
    app.use(morgan("dev"));
  }

  app.use(express.json({ limit: "2mb" }));
  app.use(express.urlencoded({ extended: true }));

  app.get("/", (_req, res) => {
    res.status(200).json({
      success: true,
      service: "resort-crm-backend",
      health: "/api/health",
    });
  });

  app.use("/api", createApiRouter(container.controllers));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return { app, container };
}
