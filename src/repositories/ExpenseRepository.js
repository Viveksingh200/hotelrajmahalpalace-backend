import { BaseRepository } from "./BaseRepository.js";
import { ExpenseModel } from "../models/Expense.model.js";

export class ExpenseRepository extends BaseRepository {
  constructor() {
    super(ExpenseModel);
  }
}
