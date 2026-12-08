import {
  resolvePropertyId,
  resolvePublicBaseUrl,
} from "../core/utils/propertyScope.js";

export class RoomController {
  constructor(roomService) {
    this.roomService = roomService;
  }

  listRooms = async (req, res) => {
    const data = await this.roomService.listRooms(
      resolvePropertyId(req),
      resolvePublicBaseUrl(req)
    );
    res.status(200).json({ success: true, data });
  };

  createCategory = async (req, res) => {
    const created = await this.roomService.createCategory(
      resolvePropertyId(req),
      req.body
    );
    res.status(201).json({ success: true, data: created });
  };

  updateCategory = async (req, res) => {
    const updated = await this.roomService.updateCategory(
      resolvePropertyId(req),
      req.params.categoryId,
      req.body
    );
    res.status(200).json({ success: true, data: updated });
  };

  markOtaRateSynced = async (req, res) => {
    const updated = await this.roomService.markOtaRateSynced(
      resolvePropertyId(req),
      req.params.categoryId
    );
    res.status(200).json({ success: true, data: updated });
  };

  deleteCategory = async (req, res) => {
    const result = await this.roomService.deleteCategory(
      resolvePropertyId(req),
      req.params.categoryId
    );
    res.status(200).json({ success: true, data: result });
  };

  updateUnit = async (req, res) => {
    const updated = await this.roomService.updateUnit(
      resolvePropertyId(req),
      req.params.categoryId,
      req.params.unitId,
      req.body
    );
    res.status(200).json({ success: true, data: updated });
  };

  exportUnitIcal = async (req, res) => {
    const cleanUnitId = String(req.params.unitId || "").replace(/\.ics$/i, "");
    const propId = req.params.propertyId
      ? String(req.params.propertyId).toUpperCase()
      : resolvePropertyId(req);
    const ics = await this.roomService.exportUnitIcal(cleanUnitId, propId);
    res.set("Content-Type", "text/calendar; charset=utf-8");
    res.set("Content-Disposition", `inline; filename="${cleanUnitId}.ics"`);
    res.status(200).send(ics);
  };

  syncUnitInboundIcal = async (req, res) => {
    const result = await this.roomService.syncUnitInboundIcal(
      resolvePropertyId(req),
      req.params.categoryId,
      req.params.unitId,
      req.body
    );
    res.status(200).json({ success: true, data: result });
  };
}
