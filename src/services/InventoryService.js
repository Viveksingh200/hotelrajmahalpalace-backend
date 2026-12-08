import { NotFoundError } from "../core/errors/AppError.js";
import { generateNextId } from "../core/utils/idGenerator.js";

export class InventoryService {
  constructor(inventoryRepository, expenseRepository = null) {
    this.inventoryRepository = inventoryRepository;
    this.expenseRepository = expenseRepository;
  }

  async listItems(propertyId = "PROP-01", filters = {}) {
    const items = await this.inventoryRepository.findAll({ propertyId });
    const q = (filters.search || "").trim().toLowerCase();

    const filtered = items.filter((item) => {
      const matchesDept =
        !filters.department ||
        filters.department === "All" ||
        (filters.department === "Need Restock"
          ? item.currentStock < item.requiredQty
          : item.department === filters.department);
      const matchesCat =
        !filters.category ||
        filters.category === "All Categories" ||
        item.category === filters.category;
      const matchesQuery =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        (item.supplier || "").toLowerCase().includes(q);

      return matchesDept && matchesCat && matchesQuery;
    });

    return {
      metrics: {
        total: items.length,
        restaurantCount: items.filter((i) => i.department === "Restaurant").length,
        resortCount: items.filter((i) => i.department === "Resort").length,
        needRestockCount: items.filter((i) => i.currentStock < i.requiredQty)
          .length,
      },
      items: filtered,
    };
  }

  async createItem(propertyId = "PROP-01", payload) {
    const id = await generateNextId(this.inventoryRepository, "STK-", 100);
    return this.inventoryRepository.create({
      ...payload,
      id,
      propertyId,
    });
  }

  async updateItem(id, patch) {
    const existing = await this.inventoryRepository.findById(id);
    if (!existing) throw new NotFoundError(`Stock item ${id} not found`);

    const nextPatch = { ...patch };
    if (patch.delta !== undefined) {
      nextPatch.currentStock = Math.max(
        0,
        existing.currentStock + Number(patch.delta)
      );
      delete nextPatch.delta;
    }

    return this.inventoryRepository.updateById(id, nextPatch);
  }

  async restockItem(id, purchasePayload = {}) {
    const existing = await this.inventoryRepository.findById(id);
    if (!existing) throw new NotFoundError(`Stock item ${id} not found`);

    const hasExplicitQty =
      purchasePayload.qtyPurchased !== undefined &&
      Number(purchasePayload.qtyPurchased) > 0;
    const addedQty = hasExplicitQty
      ? Number(purchasePayload.qtyPurchased)
      : Math.max(0, existing.requiredQty - existing.currentStock);

    const nextStock = hasExplicitQty
      ? existing.currentStock + addedQty
      : existing.requiredQty;

    const updated = await this.inventoryRepository.updateById(id, {
      currentStock: nextStock,
      ...(purchasePayload.supplier ? { supplier: purchasePayload.supplier } : {}),
    });

    const totalAmount = Number(purchasePayload.totalAmount);
    const shouldLogExpense =
      Boolean(this.expenseRepository) &&
      purchasePayload.logExpense !== false &&
      Number.isFinite(totalAmount) &&
      totalAmount > 0;

    let loggedExpense = null;
    if (shouldLogExpense) {
      const expId = await generateNextId(this.expenseRepository, "EXP-", 100);
      const department =
        existing.department === "Restaurant" ? "Restaurant" : "Hotel";
      const todayIso = new Date().toISOString().slice(0, 10);

      loggedExpense = await this.expenseRepository.create({
        id: expId,
        propertyId: existing.propertyId || "PROP-01",
        title: `${existing.name} (${addedQty || nextStock} ${existing.unit})`,
        department,
        category: existing.category,
        entryType: "Inventory Purchase",
        stockItemId: existing.id,
        qtyPurchased: addedQty || nextStock,
        unit: existing.unit,
        unitCost:
          addedQty > 0 ? Math.round(totalAmount / addedQty) : Math.round(totalAmount),
        amount: totalAmount,
        date: purchasePayload.date || todayIso,
        supplier: purchasePayload.supplier || existing.supplier || "Local Vendor",
        billRef: purchasePayload.billRef || "",
        paymentMethod: purchasePayload.paymentMethod || "Cash",
        paymentStatus: purchasePayload.paymentStatus || "Paid",
        receiptUrl: purchasePayload.receiptUrl || "",
        receiptName: purchasePayload.receiptName || "",
        notes: purchasePayload.notes || "Logged from Inventory restock",
      });
    }

    return loggedExpense ? { ...updated, loggedExpense } : updated;
  }

  async deleteItem(id) {
    const deleted = await this.inventoryRepository.deleteById(id);
    if (!deleted) throw new NotFoundError(`Stock item ${id} not found`);
    return { deletedId: id };
  }
}
