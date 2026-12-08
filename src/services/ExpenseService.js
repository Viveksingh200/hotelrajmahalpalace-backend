import { NotFoundError } from "../core/errors/AppError.js";
import { generateNextId } from "../core/utils/idGenerator.js";

/**
 * Tracks resort spending independently from Booking Revenue / Bank Accounts,
 * strictly separating Restaurant expenses from Hotel (rooms/resort) expenses.
 */
export class ExpenseService {
  constructor(expenseRepository) {
    this.expenseRepository = expenseRepository;
  }

  async listExpenses(propertyId = "PROP-01", filters = {}) {
    const all = await this.expenseRepository.findAll(
      { propertyId },
      { date: -1, createdAt: -1 }
    );
    const q = (filters.search || "").trim().toLowerCase();

    const filtered = all.filter((item) => {
      const dept = filters.department || "All";
      const matchesDept =
        dept === "All" ||
        (dept === "Pending"
          ? item.paymentStatus === "Pending"
          : dept === "Inventory Purchase" || dept === "Operational Bill"
            ? item.entryType === dept
            : item.department === dept);

      const matchesCategory =
        !filters.category ||
        filters.category === "All Categories" ||
        item.category === filters.category;

      const matchesSearch =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        (item.supplier || "").toLowerCase().includes(q) ||
        (item.billRef || "").toLowerCase().includes(q);

      return matchesDept && matchesCategory && matchesSearch;
    });

    const restaurantExpenses = all.filter((e) => e.department === "Restaurant");
    const hotelExpenses = all.filter((e) => e.department === "Hotel");
    const sumAmount = (rows) =>
      rows.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);

    const restaurantSpend = sumAmount(restaurantExpenses);
    const hotelSpend = sumAmount(hotelExpenses);
    const inventoryRestaurantSpend = sumAmount(
      restaurantExpenses.filter((e) => e.entryType === "Inventory Purchase")
    );
    const inventoryHotelSpend = sumAmount(
      hotelExpenses.filter((e) => e.entryType === "Inventory Purchase")
    );
    const pendingRows = all.filter((e) => e.paymentStatus === "Pending");

    return {
      metrics: {
        totalSpend: restaurantSpend + hotelSpend,
        restaurantSpend,
        hotelSpend,
        restaurantCount: restaurantExpenses.length,
        hotelCount: hotelExpenses.length,
        inventoryTotalSpend: inventoryRestaurantSpend + inventoryHotelSpend,
        inventoryRestaurantSpend,
        inventoryHotelSpend,
        pendingBillsCount: pendingRows.length,
        pendingBillsAmount: sumAmount(pendingRows),
      },
      expenses: filtered,
    };
  }

  async createExpense(propertyId = "PROP-01", payload) {
    const id = await generateNextId(this.expenseRepository, "EXP-", 100);
    const qty = Number(payload.qtyPurchased) || 0;
    const amount = Number(payload.amount) || 0;
    const computedUnitCost =
      Number(payload.unitCost) > 0
        ? Number(payload.unitCost)
        : qty > 0
          ? Math.round(amount / qty)
          : 0;

    return this.expenseRepository.create({
      ...payload,
      id,
      propertyId,
      qtyPurchased: qty,
      unitCost: computedUnitCost,
      amount,
    });
  }

  async updateExpense(id, patch) {
    const existing = await this.expenseRepository.findById(id);
    if (!existing) throw new NotFoundError(`Expense ${id} not found`);

    const nextQty =
      patch.qtyPurchased !== undefined
        ? Number(patch.qtyPurchased) || 0
        : existing.qtyPurchased;
    const nextAmount =
      patch.amount !== undefined
        ? Number(patch.amount) || 0
        : existing.amount;

    return this.expenseRepository.updateById(id, {
      ...patch,
      qtyPurchased: nextQty,
      amount: nextAmount,
      unitCost:
        patch.unitCost !== undefined
          ? Number(patch.unitCost) || 0
          : nextQty > 0
            ? Math.round(nextAmount / nextQty)
            : existing.unitCost,
    });
  }

  async togglePaymentStatus(id) {
    const existing = await this.expenseRepository.findById(id);
    if (!existing) throw new NotFoundError(`Expense ${id} not found`);

    return this.expenseRepository.updateById(id, {
      paymentStatus: existing.paymentStatus === "Paid" ? "Pending" : "Paid",
    });
  }

  async deleteExpense(id) {
    const deleted = await this.expenseRepository.deleteById(id);
    if (!deleted) throw new NotFoundError(`Expense ${id} not found`);
    return { deletedId: id };
  }
}
