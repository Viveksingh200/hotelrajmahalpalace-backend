import * as yup from "yup";

export const createStockItemSchema = yup.object({
  name: yup
    .string()
    .trim()
    .min(2, "Item name is required")
    .required("Item name is required"),
  department: yup
    .string()
    .oneOf(["Restaurant", "Resort"])
    .required("Department is required"),
  category: yup
    .string()
    .trim()
    .min(2, "Category is required")
    .required("Category is required"),
  currentStock: yup
    .number()
    .typeError("Current stock must be a number")
    .min(0, "Current stock cannot be negative")
    .required("Current stock is required"),
  requiredQty: yup
    .number()
    .typeError("Required quantity must be a number")
    .min(1, "Required stock must be at least 1")
    .required("Required quantity is required"),
  unit: yup.string().trim().min(1).default("kg"),
  supplier: yup.string().trim().default("Local Vendor"),
  estimatedCost: yup.string().trim().default("—"),
  notes: yup.string().trim().max(400).default(""),
});

export const updateStockItemSchema = yup.object({
  name: yup.string().trim().min(2),
  department: yup.string().oneOf(["Restaurant", "Resort"]),
  category: yup.string().trim().min(2),
  currentStock: yup.number().min(0),
  requiredQty: yup.number().min(1),
  delta: yup.number(),
  unit: yup.string().trim().min(1),
  supplier: yup.string().trim(),
  estimatedCost: yup.string().trim(),
  notes: yup.string().trim().max(400),
});

export const restockItemSchema = yup.object({
  qtyPurchased: yup
    .number()
    .typeError("Purchased quantity must be a number")
    .min(0, "Purchased quantity cannot be negative")
    .optional(),
  totalAmount: yup
    .number()
    .typeError("Purchase amount must be a number")
    .min(0, "Purchase amount cannot be negative")
    .optional(),
  date: yup
    .string()
    .matches(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD")
    .optional(),
  supplier: yup.string().trim().optional(),
  billRef: yup.string().trim().optional(),
  paymentMethod: yup
    .string()
    .oneOf(["Cash", "UPI / Bank", "Card", "Vendor Credit"])
    .optional(),
  paymentStatus: yup.string().oneOf(["Paid", "Pending"]).optional(),
  receiptUrl: yup
    .string()
    .trim()
    .max(700000, "Receipt payload too large; use a compact photo or receipt URL")
    .test(
      "valid-receipt-url",
      "Receipt must be an http(s) URL or uploaded image/PDF",
      (val) =>
        !val || /^(https?:\/\/.+|data:(image\/|application\/pdf).+)/i.test(val)
    )
    .optional(),
  receiptName: yup.string().trim().max(160).optional(),
  notes: yup.string().trim().max(400).optional(),
  logExpense: yup.boolean().optional(),
});
