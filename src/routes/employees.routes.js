import { Router } from "express";
import { asyncHandler } from "../core/utils/asyncHandler.js";
import { authenticate } from "../core/middleware/auth.js";
import { validateRequest } from "../core/middleware/validate.js";
import {
  createEmployeeSchema,
  markAttendanceSchema,
  toggleSalarySchema,
  updateEmployeeSchema,
} from "../validators/employee.validator.js";

export function createEmployeesRouter(employeeController) {
  const router = Router();

  router.use(authenticate);
  router.get("/", asyncHandler(employeeController.listEmployees));
  router.post(
    "/",
    validateRequest(createEmployeeSchema),
    asyncHandler(employeeController.createEmployee)
  );
  router.patch(
    "/:id",
    validateRequest(updateEmployeeSchema),
    asyncHandler(employeeController.updateEmployee)
  );
  router.patch(
    "/:id/attendance",
    validateRequest(markAttendanceSchema),
    asyncHandler(employeeController.markAttendance)
  );
  router.post(
    "/:id/salary/toggle",
    validateRequest(toggleSalarySchema),
    asyncHandler(employeeController.toggleSalaryStatus)
  );
  router.delete("/:id", asyncHandler(employeeController.deleteEmployee));

  return router;
}
