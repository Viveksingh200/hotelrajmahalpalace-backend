import * as yup from "yup";

const roomAllocationTest = {
  name: "room-allocation",
  message: "Occupied + Maintenance + Reserved cannot exceed Total Rooms",
  test(value) {
    if (!value) return true;
    const total = Number(value.total);
    if (!Number.isFinite(total)) return true;
    const used =
      (Number(value.occupied) || 0) +
      (Number(value.maintenance) || 0) +
      (Number(value.reserved) || 0);
    return used <= total;
  },
};

export const createRoomCategorySchema = yup
  .object({
    name: yup
      .string()
      .trim()
      .min(2, "Room category name is required")
      .required("Room category name is required"),
    sampleRoomNumber: yup.string().trim().default("101"),
    nightlyRate: yup
      .number()
      .typeError("Nightly price must be a number")
      .min(500, "Minimum nightly rate is ₹500")
      .required("Nightly price is required"),
    total: yup
      .number()
      .typeError("Total rooms must be a number")
      .integer("Total rooms must be a whole number")
      .min(1, "Total rooms must be at least 1")
      .required("Total rooms is required"),
    occupied: yup.number().integer().min(0).default(0),
    maintenance: yup.number().integer().min(0).default(0),
    reserved: yup.number().integer().min(0).default(0),
    isAvailableForBooking: yup.boolean().default(true),
  })
  .test(roomAllocationTest);

export const updateRoomCategorySchema = yup
  .object({
    name: yup.string().trim().min(2, "Room category name cannot be empty"),
    sampleRoomNumber: yup.string().trim(),
    nightlyRate: yup
      .number()
      .typeError("Nightly price must be a number")
      .min(500, "Minimum nightly rate is ₹500"),
    total: yup
      .number()
      .typeError("Total rooms must be a number")
      .integer("Total rooms must be a whole number")
      .min(1, "Total rooms must be at least 1"),
    occupied: yup.number().integer().min(0),
    maintenance: yup.number().integer().min(0),
    reserved: yup.number().integer().min(0),
    isAvailableForBooking: yup.boolean(),
    otaRatePendingSync: yup.boolean(),
  })
  .test(roomAllocationTest);

const optionalIcalUrl = yup
  .string()
  .trim()
  .test(
    "valid-ical-url",
    "Must be a valid http(s) calendar link",
    (val) => !val || /^https?:\/\/.+/i.test(val)
  );

export const updateRoomUnitSchema = yup.object({
  roomNumber: yup.string().trim().min(1, "Room number is required"),
  status: yup
    .string()
    .oneOf(["Available", "Occupied", "Reserved", "Maintenance"]),
  icalFeeds: yup.object({
    bookingCom: optionalIcalUrl,
    airbnb: optionalIcalUrl,
    makemytrip: optionalIcalUrl,
  }),
});

export const syncUnitIcalSchema = yup.object({
  icsContent: yup.string().optional(),
  source: yup
    .string()
    .oneOf(["Booking.com", "Airbnb", "MakeMyTrip"])
    .default("Booking.com"),
});
