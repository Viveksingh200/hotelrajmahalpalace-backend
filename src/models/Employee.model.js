import mongoose from "mongoose";

const employeeSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    propertyId: { type: String, default: "PROP-01", index: true },
    initials: { type: String, default: "ST" },
    name: { type: String, required: true, trim: true },
    roleTitle: { type: String, required: true, trim: true },
    department: {
      type: String,
      enum: [
        "Front Desk",
        "Restaurant & Kitchen",
        "Housekeeping",
        "Maintenance",
        "Security",
      ],
      default: "Front Desk",
    },
    duties: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    email: { type: String, default: "", trim: true },
    address: { type: String, default: "Udaipur", trim: true },
    joinedDate: { type: String, default: "2026-11-29" },
    shift: { type: String, default: "Day (09:00 – 17:00)" },
    monthlySalary: { type: Number, required: true, min: 0 },
    salaryStatus: {
      type: String,
      enum: ["Paid", "Pending"],
      default: "Pending",
    },
    paymentMode: { type: String, default: "Bank Transfer" },
    accountNote: { type: String, default: "—" },
    attendanceToday: {
      type: String,
      enum: ["Present", "Late", "Half Day", "Absent", "On Leave"],
      default: "Present",
    },
    checkInTime: { type: String, default: "09:00 AM" },
    daysPresent: { type: Number, default: 1, min: 0 },
    workingDays: { type: Number, default: 1, min: 1 },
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

export const EmployeeModel =
  mongoose.models.Employee || mongoose.model("Employee", employeeSchema);
