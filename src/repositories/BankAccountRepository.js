import { BaseRepository } from "./BaseRepository.js";
import { BankAccountModel } from "../models/BankAccount.model.js";

export class BankAccountRepository extends BaseRepository {
  constructor() {
    super(BankAccountModel);
  }

  async stripAppOwnershipAndPrimary({
    propertyId = "PROP-01",
    excludeAccountId = null,
    attachedApps = [],
    clearPrimary = false,
  }) {
    const query = { propertyId };
    if (excludeAccountId) {
      query.id = { $ne: excludeAccountId };
    }

    if (clearPrimary) {
      await this.model.updateMany(query, { $set: { isPrimary: false } });
    }

    if (Array.isArray(attachedApps) && attachedApps.length > 0) {
      await this.model.updateMany(query, {
        $pull: { attachedApps: { $in: attachedApps } },
      });
    }
  }
}
