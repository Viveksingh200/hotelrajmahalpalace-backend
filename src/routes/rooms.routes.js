import { Router } from "express";
import { asyncHandler } from "../core/utils/asyncHandler.js";
import { authenticate, optionalAuth } from "../core/middleware/auth.js";
import { validateRequest } from "../core/middleware/validate.js";
import {
  createRoomCategorySchema,
  syncUnitIcalSchema,
  updateRoomCategorySchema,
  updateRoomUnitSchema,
} from "../validators/room.validator.js";

export function createRoomsRouter(roomController) {
  const router = Router();

  router.use(authenticate);
  router.get("/", asyncHandler(roomController.listRooms));
  router.post(
    "/categories",
    validateRequest(createRoomCategorySchema),
    asyncHandler(roomController.createCategory)
  );
  router.patch(
    "/categories/:categoryId",
    validateRequest(updateRoomCategorySchema),
    asyncHandler(roomController.updateCategory)
  );
  router.post(
    "/categories/:categoryId/mark-ota-synced",
    asyncHandler(roomController.markOtaRateSynced)
  );
  router.delete(
    "/categories/:categoryId",
    asyncHandler(roomController.deleteCategory)
  );
  router.patch(
    "/categories/:categoryId/units/:unitId",
    validateRequest(updateRoomUnitSchema),
    asyncHandler(roomController.updateUnit)
  );
  router.post(
    "/categories/:categoryId/units/:unitId/sync-ical",
    validateRequest(syncUnitIcalSchema),
    asyncHandler(roomController.syncUnitInboundIcal)
  );

  return router;
}

export function createIcalFeedRouter(roomController) {
  const router = Router();
  router.get(
    "/:propertyId/:unitId",
    optionalAuth,
    asyncHandler(roomController.exportUnitIcal)
  );
  router.get("/:unitId", optionalAuth, asyncHandler(roomController.exportUnitIcal));
  return router;
}
