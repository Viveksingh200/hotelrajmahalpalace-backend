import { Router } from "express";
import { asyncHandler } from "../core/utils/asyncHandler.js";
import { authenticate } from "../core/middleware/auth.js";
import { validateRequest } from "../core/middleware/validate.js";
import {
  updatePropertySchema,
  updateSyncConfigSchema,
} from "../validators/property.validator.js";

export function createPropertyRouter(propertyController) {
  const router = Router();

  router.use(authenticate);
  router.get("/", asyncHandler(propertyController.getProperty));
  router.patch(
    "/",
    validateRequest(updatePropertySchema),
    asyncHandler(propertyController.updateProfile)
  );
  router.patch(
    "/sync-config",
    validateRequest(updateSyncConfigSchema),
    asyncHandler(propertyController.updateSyncConfig)
  );

  return router;
}
