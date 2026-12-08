import { BaseRepository } from "./BaseRepository.js";
import { StockItemModel } from "../models/StockItem.model.js";

export class InventoryRepository extends BaseRepository {
  constructor() {
    super(StockItemModel);
  }
}
