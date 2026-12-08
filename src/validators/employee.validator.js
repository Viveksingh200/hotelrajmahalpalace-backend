import * as yup from "yup";

const DEPARTMENTS = [
  "Front Desk",
  "Restaurant & Kitchen",
  "Housekeeping",
  "Maintenance",
  "Security",
];

const ATTENDANCE_STATUSES = [
  "Present",
  "Late",
  "Half Day",
  "Absent",
  "On Leave",
];

export const createEmployeeSchema = yup.object({
  name: yup
    .string()
    .trim()
    .min(2, "Employee full name is required")
    .required("Employee name is required"),
  roleTitle: yup
    .string()
    .trim()
    .min(2, "Role title is required")
    .required("Role title is required"),
  department: yup.string().oneOf(DEPARTMENTS).default("Front Desk"),
  duties: yup
    .string()
    .trim()
    .min(3, "Duties description is required")
    .required("Duties description is required"),
  phone: yup
    .string()
    .trim()
    .min(6, "Phone number is required")
    .required("Phone number is required"),
  email: yup
    .string()
    .trim()
    .test(
      "email-or-empty",
      "Enter a valid staff email",
      (val) => !val || yup.string().email().isValidSync(val)
    )
    .default(""),
  address: yup.string().trim().default("Udaipur"),
  joinedDate: yup.string().trim().default("2026-11-29"),
  shift: yup.string().trim().default("Day (09:00 – 17:00)"),
  monthlySalary: yup
    .number()
    .typeError("Monthly salary must be a number")
    .min(0, "Salary cannot be negative")
    .required("Monthly salary is required"),
  salaryStatus: yup.string().oneOf(["Paid", "Pending"]).default("Pending"),
  paymentMode: yup.string().trim().default("Bank Transfer"),
  accountNote: yup.string().trim().default("—"),
  attendanceToday: yup.string().oneOf(ATTENDANCE_STATUSES).default("Present"),
});

export const updateEmployeeSchema = yup.object({
  name: yup.string().trim().min(2),
  roleTitle: yup.string().trim().min(2),
  department: yup.string().oneOf(DEPARTMENTS),
  duties: yup.string().trim().min(3),
  phone: yup.string().trim().min(6),
  email: yup
    .string()
    .trim()
    .test(
      "email-or-empty",
      "Enter a valid staff email",
      (val) => !val || yup.string().email().isValidSync(val)
    ),
  address: yup.string().trim(),
  shift: yup.string().trim(),
  monthlySalary: yup.number().min(0),
  salaryStatus: yup.string().oneOf(["Paid", "Pending"]),
  paymentMode: yup.string().trim(),
  accountNote: yup.string().trim(),
});

export const markAttendanceSchema = yup.object({
  status: yup
    .string()
    .oneOf(ATTENDANCE_STATUSES, "Invalid attendance status")
    .required("Attendance status is required"),
});

export const toggleSalarySchema = yup.object({
  salaryStatus: yup.string().oneOf(["Paid", "Pending"]).optional(),
});
