import * as yup from "yup";

export const updatePropertySchema = yup.object({
  name: yup.string().trim().min(2, "Resort name is required"),
  shortName: yup.string().trim().min(2).max(24),
  location: yup.string().trim().min(2, "Location is required"),
  propertyType: yup.string().trim(),
  status: yup.string().oneOf(["Active", "Seasonal", "Under Setup"]),
  managerName: yup.string().trim(),
  phone: yup.string().trim(),
  email: yup.string().trim().email("Enter a valid property email"),
  restaurantTables: yup.number().integer().min(0).max(200),
  gstRate: yup.number().min(0).max(28),
  gstNumber: yup.string().trim().max(20),
  checkInTime: yup.string().trim(),
  checkOutTime: yup.string().trim(),
});

export const updateSyncConfigSchema = yup.object({
  syncConfig: yup.object({
    syncMode: yup.string().oneOf(["ical_email", "channel_manager_api"]),
    inboundForwardEmail: yup
      .string()
      .trim()
      .email("Enter a valid forwarding email address"),
    forwardingEmailVerified: yup.boolean(),
    icalPollIntervalMin: yup.number().integer().min(5).max(120),
    holdLastRoomBuffer: yup.boolean(),
  }),
  channelCommissions: yup.object({
    "Booking.com": yup.number().min(0).max(50),
    MakeMyTrip: yup.number().min(0).max(50),
    Airbnb: yup.number().min(0).max(50),
    Agoda: yup.number().min(0).max(50),
    "Walk-in Online": yup.number().min(0).max(10),
    "Walk-in Cash": yup.number().min(0).max(10),
  }),
});
