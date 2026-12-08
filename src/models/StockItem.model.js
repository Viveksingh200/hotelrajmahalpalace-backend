import mongoose from "mongoose";

const stockItemSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    propertyId: { type: String, default: "PROP-01", index: true },
    name: { type: String, required: true, trim: true },
    department: {
      type: String,
      enum: ["Restaurant", "Resort"],
      default: "Restaurant",
    },
    category: { type: String, required: true, trim: true },
    currentStock: { type: Number, required: true, min: 0 },
    requiredQty: { type: Number, required: true, min: 1 },
    unit: { type: String, required: true, default: "kg" },
    supplier: { type: String, default: "Local Vendor", trim: true },
    estimatedCost: { type: String, default: "—" },
    notes: { type: String, default: "" },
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

export const StockItemModel =
  mongoose.models.StockItem || mongoose.model("StockItem", stockItemSchema);
