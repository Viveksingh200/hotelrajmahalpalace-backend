import { Router } from "express";
import { asyncHandler } from "../core/utils/asyncHandler.js";
import { authenticate } from "../core/middleware/auth.js";
import { validateRequest } from "../core/middleware/validate.js";
import {
  createExpenseSchema,
  updateExpenseSchema,
} from "../validators/expense.validator.js";

export function createExpensesRouter(expenseController) {
  const router = Router();

  router.use(authenticate);
  router.get("/", asyncHandler(expenseController.listExpenses));
  router.post(
    "/",
    validateRequest(createExpenseSchema),
    asyncHandler(expenseController.createExpense)
  );
  router.patch(
    "/:id",
    validateRequest(updateExpenseSchema),
    asyncHandler(expenseController.updateExpense)
  );
  router.patch(
    "/:id/toggle-paid",
    asyncHandler(expenseController.togglePaymentStatus)
  );
  router.delete("/:id", asyncHandler(expenseController.deleteExpense));

  return router;
}
