import * as yup from "yup";

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const RECEIPT_URL_REGEX = /^(https?:\/\/.+|data:(image\/|application\/pdf).+)/i;

const optionalReceiptUrl = yup
  .string()
  .trim()
  .max(700000, "Receipt payload too large; use a compact photo or receipt URL")
  .test(
    "valid-receipt-url",
    "Receipt must be an http(s) URL or uploaded image/PDF",
    (val) => !val || RECEIPT_URL_REGEX.test(val)
  )
  .default("");

export const EXPENSE_DEPARTMENTS = ["Restaurant", "Hotel"];
export const EXPENSE_ENTRY_TYPES = ["Inventory Purchase", "Operational Bill"];
export const EXPENSE_PAYMENT_METHODS = [
  "Cash",
  "UPI / Bank",
  "Card",
  "Vendor Credit",
];

export const createExpenseSchema = yup.object({
  title: yup
    .string()
    .trim()
    .min(2, "Expense or item description is required")
    .required("Expense title is required"),
  department: yup
    .string()
    .oneOf(EXPENSE_DEPARTMENTS, "Department must be Restaurant or Hotel")
    .required("Department is required"),
  category: yup
    .string()
    .trim()
    .min(2, "Category is required")
    .required("Category is required"),
  entryType: yup.string().oneOf(EXPENSE_ENTRY_TYPES).default("Operational Bill"),
  stockItemId: yup.string().trim().nullable().optional(),
  qtyPurchased: yup.number().min(0).default(0),
  unit: yup.string().trim().default(""),
  unitCost: yup.number().min(0).default(0),
  amount: yup
    .number()
    .typeError("Expense amount must be a number")
    .min(0, "Expense amount cannot be negative")
    .required("Expense amount is required"),
  date: yup
    .string()
    .matches(ISO_DATE_REGEX, "Date must be YYYY-MM-DD")
    .required("Expense date is required"),
  supplier: yup.string().trim().default("Local Vendor"),
  billRef: yup.string().trim().default(""),
  paymentMethod: yup.string().oneOf(EXPENSE_PAYMENT_METHODS).default("Cash"),
  paymentStatus: yup.string().oneOf(["Paid", "Pending"]).default("Paid"),
  receiptUrl: optionalReceiptUrl,
  receiptName: yup.string().trim().max(160).default(""),
  notes: yup.string().trim().max(400).default(""),
});

export const updateExpenseSchema = yup.object({
  title: yup.string().trim().min(2),
  department: yup.string().oneOf(EXPENSE_DEPARTMENTS),
  category: yup.string().trim().min(2),
  entryType: yup.string().oneOf(EXPENSE_ENTRY_TYPES),
  qtyPurchased: yup.number().min(0),
  unit: yup.string().trim(),
  unitCost: yup.number().min(0),
  amount: yup.number().min(0),
  date: yup.string().matches(ISO_DATE_REGEX, "Date must be YYYY-MM-DD"),
  supplier: yup.string().trim(),
  billRef: yup.string().trim(),
  paymentMethod: yup.string().oneOf(EXPENSE_PAYMENT_METHODS),
  paymentStatus: yup.string().oneOf(["Paid", "Pending"]),
  receiptUrl: optionalReceiptUrl.optional(),
  receiptName: yup.string().trim().max(160).optional(),
  notes: yup.string().trim().max(400),
});
