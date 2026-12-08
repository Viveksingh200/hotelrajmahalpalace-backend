import { Router } from "express";
import { asyncHandler } from "../core/utils/asyncHandler.js";
import { optionalAuth } from "../core/middleware/auth.js";
import { validateRequest } from "../core/middleware/validate.js";
import { otaEmailWebhookSchema } from "../validators/webhook.validator.js";

export function createWebhooksRouter(webhookController) {
  const router = Router();

  router.post(
    "/ota-email",
    optionalAuth,
    validateRequest(otaEmailWebhookSchema),
    asyncHandler(webhookController.ingestOtaEmail)
  );

  return router;
}
