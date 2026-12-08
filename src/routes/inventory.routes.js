import { Router } from "express";
import { asyncHandler } from "../core/utils/asyncHandler.js";
import { authenticate } from "../core/middleware/auth.js";
import { validateRequest } from "../core/middleware/validate.js";
import {
  createStockItemSchema,
  restockItemSchema,
  updateStockItemSchema,
} from "../validators/inventory.validator.js";

export function createInventoryRouter(inventoryController) {
  const router = Router();

  router.use(authenticate);
  router.get("/", asyncHandler(inventoryController.listItems));
  router.post(
    "/",
    validateRequest(createStockItemSchema),
    asyncHandler(inventoryController.createItem)
  );
  router.patch(
    "/:id",
    validateRequest(updateStockItemSchema),
    asyncHandler(inventoryController.updateItem)
  );
  router.post(
    "/:id/restock",
    validateRequest(restockItemSchema),
    asyncHandler(inventoryController.restockItem)
  );
  router.delete("/:id", asyncHandler(inventoryController.deleteItem));

  return router;
}
