import mongoose from "mongoose";

const bankAccountSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    propertyId: { type: String, default: "PROP-01", index: true },
    bankName: { type: String, required: true, trim: true },
    accountHolder: { type: String, required: true, trim: true },
    accountLast4: { type: String, required: true, trim: true },
    ifsc: { type: String, required: true, uppercase: true, trim: true },
    upiId: { type: String, default: "", trim: true },
    accountType: { type: String, default: "Current A/C" },
    attachedApps: { type: [String], default: [] },
    priorSettledByApp: {
      type: mongoose.Schema.Types.Mixed,
      default: () => ({}),
    },
    isPrimary: { type: Boolean, default: false },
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

export const BankAccountModel =
  mongoose.models.BankAccount ||
  mongoose.model("BankAccount", bankAccountSchema);
