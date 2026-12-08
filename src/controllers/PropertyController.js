import {
  resolvePropertyId,
  resolvePublicBaseUrl,
} from "../core/utils/propertyScope.js";
import { withPublicExportUrls } from "../services/RoomService.js";

export class PropertyController {
  constructor(propertyService) {
    this.propertyService = propertyService;
  }

  getProperty = async (req, res) => {
    const property = await this.propertyService.getProperty(
      resolvePropertyId(req)
    );
    res.status(200).json({
      success: true,
      data: withPublicExportUrls(property, resolvePublicBaseUrl(req)),
    });
  };

  updateProfile = async (req, res) => {
    const updated = await this.propertyService.updateProfile(
      resolvePropertyId(req),
      req.body
    );
    res.status(200).json({ success: true, data: updated });
  };

  updateSyncConfig = async (req, res) => {
    const updated = await this.propertyService.updateSyncConfig(
      resolvePropertyId(req),
      req.body
    );
    res.status(200).json({ success: true, data: updated });
  };
}
