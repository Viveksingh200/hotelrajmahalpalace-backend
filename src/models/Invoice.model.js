import mongoose from "mongoose";

const invoiceItemSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    qty: { type: Number, required: true, min: 1 },
    rate: { type: Number, required: true, min: 0 },
    amount: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const invoiceSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    propertyId: { type: String, default: "PROP-01", index: true },
    type: {
      type: String,
      enum: ["Restaurant", "Booking"],
      required: true,
    },
    date: { type: String, required: true },
    time: { type: String, default: "" },
    customerName: { type: String, required: true, trim: true },
    reference: { type: String, required: true, trim: true },
    zone: { type: String, default: "Main Dining" },
    paymentMethod: { type: String, default: "UPI QR" },
    paymentRef: { type: String, default: "" },
    status: {
      type: String,
      enum: ["Paid", "Pending"],
      default: "Paid",
    },
    subtotal: { type: Number, required: true, min: 0 },
    taxLabel: { type: String, default: "GST 12% (CGST 6% + SGST 6%)" },
    taxAmount: { type: Number, required: true, min: 0 },
    totalAmount: { type: Number, required: true, min: 0 },
    items: { type: [invoiceItemSchema], default: [] },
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

export const InvoiceModel =
  mongoose.models.Invoice || mongoose.model("Invoice", invoiceSchema);
