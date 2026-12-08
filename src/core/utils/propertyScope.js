import { env } from "../../config/env.js";

export function resolvePropertyId(req) {
  return req.user?.propertyId || req.query?.propertyId || "PROP-01";
}

export function resolvePublicBaseUrl(req) {
  if (env.publicBaseUrl) return env.publicBaseUrl;
  const host = req?.get?.("host");
  if (host) {
    return `${req.protocol || "http"}://${host}`;
  }
  return `http://localhost:${env.port}`;
}
