import mongoose from "mongoose";

const callLogSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    propertyId: { type: String, default: "PROP-01", index: true },
    callerName: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    type: {
      type: String,
      enum: ["Missed", "Incoming", "Outgoing"],
      default: "Missed",
    },
    time: { type: String, required: true },
    durationSec: { type: Number, default: 0, min: 0 },
    summary: { type: String, default: "" },
    callbackStatus: {
      type: String,
      enum: ["Needs callback", "Followed up", "Resolved"],
      default: "Needs callback",
    },
    inquiryRoom: { type: String, default: "" },
    recordingAvailable: { type: Boolean, default: false },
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

export const CallLogModel =
  mongoose.models.CallLog || mongoose.model("CallLog", callLogSchema);
