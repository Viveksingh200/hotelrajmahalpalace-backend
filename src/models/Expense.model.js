import mongoose from "mongoose";

const expenseSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    propertyId: { type: String, default: "PROP-01", index: true },
    title: { type: String, required: true, trim: true },
    department: {
      type: String,
      enum: ["Restaurant", "Hotel"],
      required: true,
      index: true,
    },
    category: { type: String, required: true, trim: true },
    entryType: {
      type: String,
      enum: ["Inventory Purchase", "Operational Bill"],
      default: "Inventory Purchase",
    },
    stockItemId: { type: String, default: null, index: true },
    qtyPurchased: { type: Number, default: 0, min: 0 },
    unit: { type: String, default: "" },
    unitCost: { type: Number, default: 0, min: 0 },
    amount: { type: Number, required: true, min: 0 },
    date: { type: String, required: true, index: true },
    supplier: { type: String, default: "Local Vendor", trim: true },
    billRef: { type: String, default: "", trim: true },
    paymentMethod: {
      type: String,
      enum: ["Cash", "UPI / Bank", "Card", "Vendor Credit"],
      default: "Cash",
    },
    paymentStatus: {
      type: String,
      enum: ["Paid", "Pending"],
      default: "Paid",
    },
    receiptUrl: { type: String, default: "", trim: true },
    receiptName: { type: String, default: "", trim: true },
    notes: { type: String, default: "", trim: true },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

export const ExpenseModel =
  mongoose.models.Expense || mongoose.model("Expense", expenseSchema);
