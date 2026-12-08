import { UserRepository } from "./repositories/UserRepository.js";
import { PropertyRepository } from "./repositories/PropertyRepository.js";
import { BookingRepository } from "./repositories/BookingRepository.js";
import { CallRepository } from "./repositories/CallRepository.js";
import { InventoryRepository } from "./repositories/InventoryRepository.js";
import { EmployeeRepository } from "./repositories/EmployeeRepository.js";
import { BankAccountRepository } from "./repositories/BankAccountRepository.js";
import { InvoiceRepository } from "./repositories/InvoiceRepository.js";
import { ExpenseRepository } from "./repositories/ExpenseRepository.js";

import { IcalBridgeService } from "./services/strategies/icalBridge.service.js";
import { EmailParserRegistry } from "./services/strategies/emailParser.strategy.js";

import { AuthService } from "./services/AuthService.js";
import { PropertyService } from "./services/PropertyService.js";
import { RoomService } from "./services/RoomService.js";
import { BookingService } from "./services/BookingService.js";
import { CalendarService } from "./services/CalendarService.js";
import { WebhookService } from "./services/WebhookService.js";
import { CallService } from "./services/CallService.js";
import { InventoryService } from "./services/InventoryService.js";
import { EmployeeService } from "./services/EmployeeService.js";
import { AccountService } from "./services/AccountService.js";
import { ReportService } from "./services/ReportService.js";
import { DashboardService } from "./services/DashboardService.js";
import { ExpenseService } from "./services/ExpenseService.js";

import { AuthController } from "./controllers/AuthController.js";
import { PropertyController } from "./controllers/PropertyController.js";
import { RoomController } from "./controllers/RoomController.js";
import { BookingController } from "./controllers/BookingController.js";
import { CalendarController } from "./controllers/CalendarController.js";
import { WebhookController } from "./controllers/WebhookController.js";
import { CallController } from "./controllers/CallController.js";
import { InventoryController } from "./controllers/InventoryController.js";
import { EmployeeController } from "./controllers/EmployeeController.js";
import { AccountController } from "./controllers/AccountController.js";
import { ReportController } from "./controllers/ReportController.js";
import { DashboardController } from "./controllers/DashboardController.js";
import { ExpenseController } from "./controllers/ExpenseController.js";

/**
 * Composition root following SOLID Dependency Inversion:
 * repositories -> domain strategies -> services -> HTTP controllers.
 */
export function createContainer() {
  const repositories = {
    user: new UserRepository(),
    property: new PropertyRepository(),
    booking: new BookingRepository(),
    call: new CallRepository(),
    inventory: new InventoryRepository(),
    employee: new EmployeeRepository(),
    bankAccount: new BankAccountRepository(),
    invoice: new InvoiceRepository(),
    expense: new ExpenseRepository(),
  };

  const strategies = {
    icalBridge: new IcalBridgeService(),
    emailParserRegistry: new EmailParserRegistry(),
  };

  const services = {
    auth: new AuthService(repositories.user),
    property: new PropertyService(repositories.property),
    room: new RoomService(
      repositories.property,
      repositories.booking,
      strategies.icalBridge
    ),
    booking: new BookingService(repositories.booking, repositories.property),
    calendar: new CalendarService(repositories.property, repositories.booking),
    webhook: new WebhookService(
      repositories.property,
      repositories.booking,
      strategies.emailParserRegistry
    ),
    call: new CallService(repositories.call),
    inventory: new InventoryService(
      repositories.inventory,
      repositories.expense
    ),
    employee: new EmployeeService(repositories.employee),
    expense: new ExpenseService(repositories.expense),
    account: new AccountService(
      repositories.bankAccount,
      repositories.booking,
      repositories.property
    ),
    report: new ReportService(
      repositories.invoice,
      repositories.booking,
      repositories.property
    ),
    dashboard: new DashboardService(
      repositories.property,
      repositories.booking,
      repositories.call,
      repositories.inventory,
      repositories.employee
    ),
  };

  const controllers = {
    auth: new AuthController(services.auth),
    property: new PropertyController(services.property),
    room: new RoomController(services.room),
    booking: new BookingController(services.booking),
    calendar: new CalendarController(services.calendar),
    webhook: new WebhookController(services.webhook),
    call: new CallController(services.call),
    inventory: new InventoryController(services.inventory),
    employee: new EmployeeController(services.employee),
    account: new AccountController(services.account),
    report: new ReportController(services.report),
    dashboard: new DashboardController(services.dashboard),
    expense: new ExpenseController(services.expense),
  };

  return { repositories, strategies, services, controllers };
}
