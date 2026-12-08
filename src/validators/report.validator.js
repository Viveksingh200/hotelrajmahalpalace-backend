import * as yup from "yup";

export const createInvoiceSchema = yup.object({
  type: yup
    .string()
    .oneOf(["Restaurant", "Booking"])
    .default("Restaurant"),
  date: yup.string().trim().default("2026-11-29"),
  time: yup.string().trim().default("Just now"),
  customerName: yup
    .string()
    .trim()
    .min(2, "Guest or table name is required")
    .required("Guest or table name is required"),
  reference: yup
    .string()
    .trim()
    .min(2, "Reference is required")
    .required("Reference is required"),
  zone: yup.string().trim().default("Main Dining"),
  paymentMethod: yup.string().trim().default("UPI QR"),
  paymentRef: yup.string().trim().default("WALKIN-POS"),
  status: yup.string().oneOf(["Paid", "Pending"]).default("Paid"),
  taxRate: yup.number().min(0).max(28).default(5),
  items: yup
    .array()
    .of(
      yup.object({
        name: yup.string().trim().required("Item name is required"),
        qty: yup.number().integer().min(1).required(),
        rate: yup.number().min(0).required(),
      })
    )
    .min(1, "Add at least one bill item")
    .required("Bill items are required"),
});
