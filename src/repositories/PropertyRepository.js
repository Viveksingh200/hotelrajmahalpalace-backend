import { BaseRepository } from "./BaseRepository.js";
import { PropertyModel } from "../models/Property.model.js";

export class PropertyRepository extends BaseRepository {
  constructor() {
    super(PropertyModel);
  }

  async getPrimary(propertyId = "PROP-01") {
    const found = await this.findById(propertyId);
    if (found) return found;
    const all = await this.findAll({}, { createdAt: 1 });
    return all[0] || null;
  }
}
