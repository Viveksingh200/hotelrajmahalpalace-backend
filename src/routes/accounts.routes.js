import { Router } from "express";
import { asyncHandler } from "../core/utils/asyncHandler.js";
import { authenticate } from "../core/middleware/auth.js";
import { validateRequest } from "../core/middleware/validate.js";
import {
  createBankAccountSchema,
  updateBankAccountSchema,
} from "../validators/account.validator.js";

export function createAccountsRouter(accountController) {
  const router = Router();

  router.use(authenticate);
  router.get("/", asyncHandler(accountController.getSummary));
  router.post(
    "/",
    validateRequest(createBankAccountSchema),
    asyncHandler(accountController.createAccount)
  );
  router.patch(
    "/:id",
    validateRequest(updateBankAccountSchema),
    asyncHandler(accountController.updateAccount)
  );
  router.delete("/:id", asyncHandler(accountController.deleteAccount));

  return router;
}
