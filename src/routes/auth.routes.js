import { Router } from "express";
import { asyncHandler } from "../core/utils/asyncHandler.js";
import { authenticate } from "../core/middleware/auth.js";
import { validateRequest } from "../core/middleware/validate.js";
import {
  forgotPasswordSchema,
  loginSchema,
  registerUserSchema,
} from "../validators/auth.validator.js";

export function createAuthRouter(authController) {
  const router = Router();

  router.post(
    "/login",
    validateRequest(loginSchema),
    asyncHandler(authController.login)
  );
  router.post(
    "/register",
    validateRequest(registerUserSchema),
    asyncHandler(authController.register)
  );
  router.post(
    "/forgot-password",
    validateRequest(forgotPasswordSchema),
    asyncHandler(authController.forgotPassword)
  );
  router.get("/me", authenticate, asyncHandler(authController.me));

  return router;
}
