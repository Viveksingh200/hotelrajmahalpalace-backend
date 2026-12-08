import { Router } from "express";
import { asyncHandler } from "../core/utils/asyncHandler.js";
import { authenticate } from "../core/middleware/auth.js";
import { validateRequest } from "../core/middleware/validate.js";
import { calendarQuerySchema } from "../validators/booking.validator.js";

export function createCalendarRouter(calendarController) {
  const router = Router();

  router.use(authenticate);
  router.get(
    "/availability",
    validateRequest(calendarQuerySchema, "query"),
    asyncHandler(calendarController.getTimeline)
  );

  return router;
}
