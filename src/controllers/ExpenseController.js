import { resolvePropertyId } from "../core/utils/propertyScope.js";

export class ExpenseController {
  constructor(expenseService) {
    this.expenseService = expenseService;
  }

  listExpenses = async (req, res) => {
    const data = await this.expenseService.listExpenses(
      resolvePropertyId(req),
      req.query
    );
    res.status(200).json({ success: true, data });
  };

  createExpense = async (req, res) => {
    const created = await this.expenseService.createExpense(
      resolvePropertyId(req),
      req.body
    );
    res.status(201).json({ success: true, data: created });
  };

  updateExpense = async (req, res) => {
    const updated = await this.expenseService.updateExpense(
      req.params.id,
      req.body
    );
    res.status(200).json({ success: true, data: updated });
  };

  togglePaymentStatus = async (req, res) => {
    const updated = await this.expenseService.togglePaymentStatus(req.params.id);
    res.status(200).json({ success: true, data: updated });
  };

  deleteExpense = async (req, res) => {
    const result = await this.expenseService.deleteExpense(req.params.id);
    res.status(200).json({ success: true, data: result });
  };
}
