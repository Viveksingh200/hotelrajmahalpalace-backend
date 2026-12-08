import { BaseRepository } from "./BaseRepository.js";
import { InvoiceModel } from "../models/Invoice.model.js";

export class InvoiceRepository extends BaseRepository {
  constructor() {
    super(InvoiceModel);
  }
}
