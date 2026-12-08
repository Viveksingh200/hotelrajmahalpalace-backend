import { resolvePropertyId } from "../core/utils/propertyScope.js";

export class ReportController {
  constructor(reportService) {
    this.reportService = reportService;
  }

  getSummary = async (req, res) => {
    const period = req.query?.period || "month";
    const data = await this.reportService.getSummary(
      resolvePropertyId(req),
      period
    );
    res.status(200).json({ success: true, data });
  };

  listInvoices = async (req, res) => {
    const data = await this.reportService.listInvoices(
      resolvePropertyId(req),
      req.query
    );
    res.status(200).json({ success: true, data });
  };

  createInvoice = async (req, res) => {
    const created = await this.reportService.createInvoice(
      resolvePropertyId(req),
      req.body
    );
    res.status(201).json({ success: true, data: created });
  };

  toggleInvoicePaid = async (req, res) => {
    const updated = await this.reportService.toggleInvoicePaid(req.params.id);
    res.status(200).json({ success: true, data: updated });
  };
}
