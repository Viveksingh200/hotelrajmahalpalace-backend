import * as yup from "yup";

const VALID_APPS = [
  "Booking.com",
  "MakeMyTrip",
  "Airbnb",
  "Agoda",
  "Walk-in Online",
];

export const createBankAccountSchema = yup.object({
  bankName: yup
    .string()
    .trim()
    .min(2, "Bank name is required")
    .required("Bank name is required"),
  accountHolder: yup.string().trim().default("Resortia Hospitality Pvt Ltd"),
  accountLast4: yup
    .string()
    .trim()
    .matches(/^\d{4}$/, "Enter the last 4 digits of account number")
    .required("Last 4 digits are required"),
  ifsc: yup
    .string()
    .trim()
    .uppercase()
    .matches(/^[A-Z]{4}0[A-Z0-9]{6}$/, "Enter a valid 11-character IFSC code")
    .required("IFSC code is required"),
  upiId: yup.string().trim().default(""),
  accountType: yup.string().trim().default("Current A/C"),
  attachedApps: yup.array().of(yup.string().oneOf(VALID_APPS)).default([]),
  isPrimary: yup.boolean().default(false),
});

export const updateBankAccountSchema = yup.object({
  bankName: yup.string().trim().min(2),
  accountHolder: yup.string().trim().min(2),
  accountLast4: yup
    .string()
    .trim()
    .matches(/^\d{4}$/, "Enter exactly 4 digits"),
  ifsc: yup
    .string()
    .trim()
    .uppercase()
    .matches(/^[A-Z]{4}0[A-Z0-9]{6}$/, "Enter a valid 11-character IFSC code"),
  upiId: yup.string().trim(),
  accountType: yup.string().trim(),
  attachedApps: yup.array().of(yup.string().oneOf(VALID_APPS)),
  isPrimary: yup.boolean(),
});
