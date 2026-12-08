import { resolvePropertyId } from "../core/utils/propertyScope.js";

export class WebhookController {
  constructor(webhookService) {
    this.webhookService = webhookService;
  }

  ingestOtaEmail = async (req, res) => {
    const result = await this.webhookService.ingestOtaEmail(
      resolvePropertyId(req),
      req.body
    );
    const status = result.action === "CREATED" ? 201 : 200;
    res.status(status).json({ success: true, data: result });
  };
}
