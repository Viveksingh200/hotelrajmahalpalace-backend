import { Router } from "express";
import { createAuthRouter } from "./auth.routes.js";
import { createPropertyRouter } from "./property.routes.js";
import { createIcalFeedRouter, createRoomsRouter } from "./rooms.routes.js";
import { createBookingsRouter } from "./bookings.routes.js";
import { createCalendarRouter } from "./calendar.routes.js";
import { createWebhooksRouter } from "./webhooks.routes.js";
import { createCallsRouter } from "./calls.routes.js";
import { createInventoryRouter } from "./inventory.routes.js";
import { createEmployeesRouter } from "./employees.routes.js";
import { createAccountsRouter } from "./accounts.routes.js";
import { createReportsRouter } from "./reports.routes.js";
import { createDashboardRouter } from "./dashboard.routes.js";
import { createExpensesRouter } from "./expenses.routes.js";

export function createApiRouter(controllers) {
  const router = Router();

  router.get("/health", (_req, res) => {
    res.status(200).json({
      success: true,
      data: {
        service: "resort-crm-backend",
        status: "healthy",
        timestamp: new Date().toISOString(),
      },
    });
  });

  router.use("/auth", createAuthRouter(controllers.auth));
  router.use("/property", createPropertyRouter(controllers.property));
  router.use("/rooms", createRoomsRouter(controllers.room));
  router.use("/ical", createIcalFeedRouter(controllers.room));
  router.use("/bookings", createBookingsRouter(controllers.booking));
  router.use("/calendar", createCalendarRouter(controllers.calendar));
  router.use("/webhooks", createWebhooksRouter(controllers.webhook));
  router.use("/calls", createCallsRouter(controllers.call));
  router.use("/inventory", createInventoryRouter(controllers.inventory));
  router.use("/employees", createEmployeesRouter(controllers.employee));
  router.use("/accounts", createAccountsRouter(controllers.account));
  router.use("/reports", createReportsRouter(controllers.report));
  router.use("/dashboard", createDashboardRouter(controllers.dashboard));
  router.use("/expenses", createExpensesRouter(controllers.expense));

  return router;
}
