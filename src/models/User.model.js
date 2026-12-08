import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: { type: String, required: true, select: false },
    role: {
      type: String,
      enum: ["Owner & manager", "Front Desk", "Restaurant Manager", "Staff"],
      default: "Owner & manager",
    },
    initials: { type: String, default: "AR" },
    propertyId: { type: String, default: "PROP-01" },
    lastResetRequestedAt: { type: Date, default: null },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret._id;
        delete ret.__v;
        delete ret.passwordHash;
        return ret;
      },
    },
  }
);

export const UserModel =
  mongoose.models.User || mongoose.model("User", userSchema);
