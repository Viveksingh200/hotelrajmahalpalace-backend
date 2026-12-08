import { Router } from "express";
import { asyncHandler } from "../core/utils/asyncHandler.js";
import { authenticate } from "../core/middleware/auth.js";
import { validateRequest } from "../core/middleware/validate.js";
import {
  createBookingSchema,
  updateBookingSchema,
} from "../validators/booking.validator.js";

export function createBookingsRouter(bookingController) {
  const router = Router();

  router.use(authenticate);
  router.get("/", asyncHandler(bookingController.listBookings));
  router.post("/sync-ota", asyncHandler(bookingController.syncOtaChannels));
  router.post(
    "/",
    validateRequest(createBookingSchema),
    asyncHandler(bookingController.createWalkIn)
  );
  router.get("/:id", asyncHandler(bookingController.getBooking));
  router.patch(
    "/:id",
    validateRequest(updateBookingSchema),
    asyncHandler(bookingController.updateBooking)
  );
  router.delete("/:id", asyncHandler(bookingController.deleteBooking));

  return router;
}
