import { Router } from "express";
import { asyncHandler } from "../core/utils/asyncHandler.js";
import { authenticate } from "../core/middleware/auth.js";
import { validateRequest } from "../core/middleware/validate.js";
import { updateCallSchema } from "../validators/call.validator.js";

export function createCallsRouter(callController) {
  const router = Router();

  router.use(authenticate);
  router.get("/", asyncHandler(callController.listCalls));
  router.patch(
    "/:id",
    validateRequest(updateCallSchema),
    asyncHandler(callController.updateCall)
  );

  return router;
}
