import mongoose from "mongoose";

const bookingSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    propertyId: { type: String, default: "PROP-01", index: true },
    initials: { type: String, default: "G" },
    guestName: { type: String, required: true, trim: true },
    guestEmail: { type: String, default: "", trim: true },
    guestPhone: { type: String, default: "", trim: true },
    unitId: { type: String, default: null },
    roomNumber: { type: String, required: true, trim: true },
    roomTier: { type: String, default: "Suite" },
    roomName: { type: String, required: true },
    roomCategory: { type: String, default: "" },
    dateRange: { type: String, default: "" },
    checkInDate: { type: String, required: true, index: true },
    checkOutDate: { type: String, required: true, index: true },
    guestsCount: { type: Number, default: 2, min: 1 },
    bookingType: {
      type: String,
      enum: ["Walk-in", "OTA"],
      default: "Walk-in",
    },
    source: { type: String, default: "Walk-in" },
    otaReference: { type: String, default: null, index: true },
    icalUid: { type: String, default: null, index: true },
    syncMode: { type: String, default: "Manual" },
    lastSyncedAt: { type: String, default: null },
    needsGuestInfo: { type: Boolean, default: false },
    reviewStatus: {
      type: String,
      enum: ["Verified", "Needs Guest Info", "Needs Review"],
      default: "Verified",
    },
    syncNote: { type: String, default: "" },
    status: {
      type: String,
      enum: ["Confirmed", "Checked in", "Arriving", "Checked Out", "Cancelled"],
      default: "Confirmed",
    },
    paymentMethod: {
      type: String,
      enum: ["Cash", "Online"],
      default: "Cash",
    },
    paymentReference: { type: String, default: "" },
    totalAmount: { type: String, required: true },
    paymentStatus: {
      type: String,
      enum: ["Paid", "Deposit Only", "Pending"],
      default: "Paid",
    },
    commissionPct: { type: Number, default: null },
    netPayout: { type: Number, default: null },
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

export const BookingModel =
  mongoose.models.Booking || mongoose.model("Booking", bookingSchema);
