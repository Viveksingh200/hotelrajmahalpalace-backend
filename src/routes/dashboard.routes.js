import { Router } from "express";
import { asyncHandler } from "../core/utils/asyncHandler.js";
import { authenticate } from "../core/middleware/auth.js";

export function createDashboardRouter(dashboardController) {
  const router = Router();

  router.use(authenticate);
  router.get("/overview", asyncHandler(dashboardController.getOverview));

  return router;
}
