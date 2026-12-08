import * as yup from "yup";

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export const createBookingSchema = yup
  .object({
    guestName: yup
      .string()
      .trim()
      .min(2, "Guest name is required")
      .required("Guest name is required"),
    guestPhone: yup.string().trim().default(""),
    guestEmail: yup
      .string()
      .trim()
      .test(
        "email-or-empty",
        "Enter a valid email address",
        (val) => !val || yup.string().email().isValidSync(val)
      )
      .default(""),
    roomId: yup.string().trim().required("Room category is required"),
    unitId: yup.string().trim().nullable().optional(),
    roomNumber: yup.string().trim().optional(),
    checkInDate: yup
      .string()
      .matches(ISO_DATE_REGEX, "Check-in date must be YYYY-MM-DD")
      .required("Check-in date is required"),
    checkOutDate: yup
      .string()
      .matches(ISO_DATE_REGEX, "Check-out date must be YYYY-MM-DD")
      .required("Check-out date is required"),
    guestsCount: yup
      .number()
      .typeError("Guests count must be a number")
      .integer()
      .min(1, "At least 1 guest is required")
      .max(12)
      .default(2),
    paymentMethod: yup
      .string()
      .oneOf(["Cash", "Online"], "Select Cash or Online payment")
      .required("Payment method is required"),
    paymentStatus: yup
      .string()
      .oneOf(["Paid", "Deposit Only", "Pending"])
      .default("Paid"),
    paymentReference: yup.string().trim().default(""),
    totalAmount: yup.string().trim().optional(),
    notes: yup.string().trim().max(500).default(""),
  })
  .test(
    "checkout-after-checkin",
    "Check-out must be on or after check-in",
    (val) => {
      if (!val?.checkInDate || !val?.checkOutDate) return true;
      return val.checkOutDate >= val.checkInDate;
    }
  );

export const updateBookingSchema = yup
  .object({
    guestName: yup.string().trim().min(2, "Guest name cannot be empty"),
    guestPhone: yup.string().trim(),
    guestEmail: yup
      .string()
      .trim()
      .test(
        "email-or-empty",
        "Enter a valid email address",
        (val) => !val || yup.string().email().isValidSync(val)
      ),
    roomNumber: yup.string().trim().min(1),
    checkInDate: yup.string().matches(ISO_DATE_REGEX, "Invalid check-in date"),
    checkOutDate: yup.string().matches(ISO_DATE_REGEX, "Invalid check-out date"),
    guestsCount: yup.number().integer().min(1).max(12),
    status: yup
      .string()
      .oneOf(["Confirmed", "Checked in", "Arriving", "Checked Out", "Cancelled"]),
    paymentMethod: yup.string().oneOf(["Cash", "Online"]),
    paymentStatus: yup.string().oneOf(["Paid", "Deposit Only", "Pending"]),
    paymentReference: yup.string().trim(),
    needsGuestInfo: yup.boolean(),
    reviewStatus: yup
      .string()
      .oneOf(["Verified", "Needs Guest Info", "Needs Review"]),
    netPayout: yup.number().min(0).nullable(),
    commissionPct: yup.number().min(0).max(50).nullable(),
    lastSyncedAt: yup.string().trim(),
    notes: yup.string().trim().max(500),
  })
  .test(
    "checkout-after-checkin-update",
    "Check-out must be on or after check-in",
    (val) => {
      if (!val?.checkInDate || !val?.checkOutDate) return true;
      return val.checkOutDate >= val.checkInDate;
    }
  );

export const calendarQuerySchema = yup.object({
  startDate: yup
    .string()
    .matches(ISO_DATE_REGEX, "startDate must be YYYY-MM-DD")
    .default("2026-11-27"),
  days: yup.number().integer().min(1).max(60).default(14),
  categoryId: yup.string().trim().default("ALL"),
});
