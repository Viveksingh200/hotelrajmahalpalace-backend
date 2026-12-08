import { BaseRepository } from "./BaseRepository.js";
import { UserModel } from "../models/User.model.js";

export class UserRepository extends BaseRepository {
  constructor() {
    super(UserModel);
  }

  async findByEmailWithPassword(email) {
    const doc = await this.model
      .findOne({ email: String(email || "").toLowerCase().trim() })
      .select("+passwordHash");
    return doc;
  }

  async findByEmail(email) {
    const doc = await this.model.findOne({
      email: String(email || "").toLowerCase().trim(),
    });
    return doc ? doc.toJSON() : null;
  }
}
