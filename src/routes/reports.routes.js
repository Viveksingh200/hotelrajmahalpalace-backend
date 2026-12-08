import { Router } from "express";
import { asyncHandler } from "../core/utils/asyncHandler.js";
import { authenticate } from "../core/middleware/auth.js";
import { validateRequest } from "../core/middleware/validate.js";
import { createInvoiceSchema } from "../validators/report.validator.js";

export function createReportsRouter(reportController) {
  const router = Router();

  router.use(authenticate);
  router.get("/summary", asyncHandler(reportController.getSummary));
  router.get("/invoices", asyncHandler(reportController.listInvoices));
  router.post(
    "/invoices",
    validateRequest(createInvoiceSchema),
    asyncHandler(reportController.createInvoice)
  );
  router.patch(
    "/invoices/:id/toggle-paid",
    asyncHandler(reportController.toggleInvoicePaid)
  );

  return router;
}
