import { resolvePropertyId } from "../core/utils/propertyScope.js";

export class CallController {
  constructor(callService) {
    this.callService = callService;
  }

  listCalls = async (req, res) => {
    const data = await this.callService.listCalls(
      resolvePropertyId(req),
      req.query
    );
    res.status(200).json({ success: true, data });
  };

  updateCall = async (req, res) => {
    const updated = await this.callService.updateCall(req.params.id, req.body);
    res.status(200).json({ success: true, data: updated });
  };
}
