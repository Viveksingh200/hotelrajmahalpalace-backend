import { resolvePropertyId } from "../core/utils/propertyScope.js";

export class AccountController {
  constructor(accountService) {
    this.accountService = accountService;
  }

  getSummary = async (req, res) => {
    const payoutMode = req.query?.payoutMode === "gross" ? "gross" : "net";
    const data = await this.accountService.getAccountSummary(
      resolvePropertyId(req),
      payoutMode
    );
    res.status(200).json({ success: true, data });
  };

  createAccount = async (req, res) => {
    const created = await this.accountService.createAccount(
      resolvePropertyId(req),
      req.body
    );
    res.status(201).json({ success: true, data: created });
  };

  updateAccount = async (req, res) => {
    const updated = await this.accountService.updateAccount(
      req.params.id,
      req.body
    );
    res.status(200).json({ success: true, data: updated });
  };

  deleteAccount = async (req, res) => {
    const result = await this.accountService.deleteAccount(req.params.id);
    res.status(200).json({ success: true, data: result });
  };
}
