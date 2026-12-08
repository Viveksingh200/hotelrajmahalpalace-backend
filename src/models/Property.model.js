import mongoose from "mongoose";

const roomUnitSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    roomNumber: { type: String, required: true, trim: true },
    label: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: ["Available", "Occupied", "Reserved", "Maintenance"],
      default: "Available",
    },
    exportIcalUrl: { type: String, default: "" },
    icalFeeds: {
      bookingCom: { type: String, default: "" },
      airbnb: { type: String, default: "" },
      makemytrip: { type: String, default: "" },
    },
    lastIcalSyncAt: { type: String, default: "No OTA URLs" },
    syncStatus: {
      type: String,
      enum: ["Healthy", "Needs URLs", "Warning"],
      default: "Needs URLs",
    },
  },
  { _id: false }
);

const roomCategorySchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    name: { type: String, required: true, trim: true },
    pluralName: { type: String, required: true, trim: true },
    tier: { type: String, default: "Suite" },
    sampleRoomNumber: { type: String, default: "101" },
    nightlyRate: { type: Number, required: true, min: 500 },
    rate: { type: String, required: true },
    total: { type: Number, required: true, min: 1 },
    occupied: { type: Number, default: 0, min: 0 },
    maintenance: { type: Number, default: 0, min: 0 },
    reserved: { type: Number, default: 0, min: 0 },
    isAvailableForBooking: { type: Boolean, default: true },
    otaRatePendingSync: { type: Boolean, default: false },
    lastRateUpdatedAt: { type: String, default: "Synced" },
    units: { type: [roomUnitSchema], default: [] },
  },
  { _id: false }
);

const propertySchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    shortName: { type: String, required: true, trim: true },
    location: { type: String, required: true, trim: true },
    propertyType: { type: String, default: "Luxury Resort" },
    status: {
      type: String,
      enum: ["Active", "Seasonal", "Under Setup"],
      default: "Active",
    },
    totalRooms: { type: Number, default: 30 },
    occupiedRooms: { type: Number, default: 0 },
    maintenanceRooms: { type: Number, default: 0 },
    reservedRooms: { type: Number, default: 0 },
    restaurantTables: { type: Number, default: 12 },
    checkInTime: { type: String, default: "14:00" },
    checkOutTime: { type: String, default: "11:00" },
    gstRate: { type: Number, default: 12 },
    gstNumber: { type: String, default: "08AABCR1234F1Z5" },
    managerName: { type: String, default: "Aarav Rao" },
    phone: { type: String, default: "" },
    email: { type: String, default: "" },
    syncConfig: {
      syncMode: {
        type: String,
        enum: ["ical_email", "channel_manager_api"],
        default: "ical_email",
      },
      inboundForwardEmail: { type: String, default: "" },
      forwardingEmailVerified: { type: Boolean, default: false },
      icalPollIntervalMin: { type: Number, default: 15 },
      lastSyncAt: { type: String, default: "Not synced yet" },
      holdLastRoomBuffer: { type: Boolean, default: false },
    },
    channelCommissions: {
      type: mongoose.Schema.Types.Mixed,
      default: () => ({
        "Booking.com": 15,
        MakeMyTrip: 18,
        Airbnb: 3,
        Agoda: 15,
        "Walk-in Online": 0,
        "Walk-in Cash": 0,
      }),
    },
    roomCategories: { type: [roomCategorySchema], default: [] },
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

export const PropertyModel =
  mongoose.models.Property || mongoose.model("Property", propertySchema);
