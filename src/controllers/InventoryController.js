import { resolvePropertyId } from "../core/utils/propertyScope.js";

export class InventoryController {
  constructor(inventoryService) {
    this.inventoryService = inventoryService;
  }

  listItems = async (req, res) => {
    const data = await this.inventoryService.listItems(
      resolvePropertyId(req),
      req.query
    );
    res.status(200).json({ success: true, data });
  };

  createItem = async (req, res) => {
    const created = await this.inventoryService.createItem(
      resolvePropertyId(req),
      req.body
    );
    res.status(201).json({ success: true, data: created });
  };

  updateItem = async (req, res) => {
    const updated = await this.inventoryService.updateItem(
      req.params.id,
      req.body
    );
    res.status(200).json({ success: true, data: updated });
  };

  restockItem = async (req, res) => {
    const updated = await this.inventoryService.restockItem(
      req.params.id,
      req.body || {}
    );
    res.status(200).json({ success: true, data: updated });
  };

  deleteItem = async (req, res) => {
    const result = await this.inventoryService.deleteItem(req.params.id);
    res.status(200).json({ success: true, data: result });
  };
}
