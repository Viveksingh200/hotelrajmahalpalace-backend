import { NotFoundError } from "../core/errors/AppError.js";

function formatShortPropertyName(name = "") {
  const cleaned = name.trim();
  if (!cleaned) return "Property";
  if (cleaned.length <= 18) return cleaned;
  return cleaned.split(/\s+/).slice(0, 2).join(" ");
}

export class PropertyService {
  constructor(propertyRepository) {
    this.propertyRepository = propertyRepository;
  }

  async getProperty(propertyId = "PROP-01") {
    const property = await this.propertyRepository.getPrimary(propertyId);
    if (!property) {
      throw new NotFoundError("Property profile not found");
    }
    return property;
  }

  async updateProfile(propertyId = "PROP-01", patch) {
    const existing = await this.getProperty(propertyId);
    const nextName = patch.name ? patch.name.trim() : existing.name;

    return this.propertyRepository.updateById(existing.id, {
      ...patch,
      name: nextName,
      shortName: patch.shortName
        ? patch.shortName.trim()
        : formatShortPropertyName(nextName),
      gstNumber:
        patch.gstNumber !== undefined
          ? patch.gstNumber.trim().toUpperCase()
          : existing.gstNumber,
    });
  }

  async updateSyncConfig(propertyId = "PROP-01", { syncConfig, channelCommissions }) {
    const existing = await this.getProperty(propertyId);
    const updatePayload = {};

    if (syncConfig) {
      updatePayload.syncConfig = {
        ...existing.syncConfig,
        ...syncConfig,
        lastSyncAt: "Saved just now",
      };
    }

    if (channelCommissions) {
      updatePayload.channelCommissions = {
        ...(existing.channelCommissions || {}),
        ...channelCommissions,
      };
    }

    return this.propertyRepository.updateById(existing.id, updatePayload);
  }
}
