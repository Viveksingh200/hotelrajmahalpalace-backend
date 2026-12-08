import { NotFoundError } from "../core/errors/AppError.js";
import { generateNextId } from "../core/utils/idGenerator.js";

function parseInrAmount(value) {
  if (typeof value === "number") return value;
  const digits = String(value || "").replace(/[^\d]/g, "");
  return Number(digits) || 0;
}

function formatShortDate(isoDate) {
  if (!isoDate) return "";
  const parsed = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "2-digit",
    timeZone: "UTC",
  });
}

export function computePayoutBreakdown(booking, channelCommissions = {}) {
  const grossAmount = parseInrAmount(booking.totalAmount);
  const commissionPct =
    booking.commissionPct !== null && booking.commissionPct !== undefined
      ? Number(booking.commissionPct)
      : booking.bookingType === "Walk-in"
        ? 0
        : Number(channelCommissions[booking.source || "Booking.com"] ?? 0);

  const commissionAmount = Math.round((grossAmount * commissionPct) / 100);
  const netPayout =
    booking.netPayout !== null && booking.netPayout !== undefined
      ? Number(booking.netPayout)
      : Math.max(0, grossAmount - commissionAmount);

  return {
    grossAmount,
    commissionPct,
    commissionAmount,
    netPayout,
  };
}

export class BookingService {
  constructor(bookingRepository, propertyRepository) {
    this.bookingRepository = bookingRepository;
    this.propertyRepository = propertyRepository;
  }

  async listBookings(propertyId = "PROP-01", filters = {}) {
    const property = await this.propertyRepository.getPrimary(propertyId);
    const all = await this.bookingRepository.findAll({ propertyId });
    const commissions = property?.channelCommissions || {};
    const q = (filters.search || "").trim().toLowerCase();

    return all
      .filter((item) => {
        const matchesStatus =
          !filters.status ||
          filters.status === "All" ||
          (filters.status === "Needs Action"
            ? Boolean(item.needsGuestInfo) ||
              item.reviewStatus === "Needs Review"
            : item.status === filters.status);

        const matchesType =
          !filters.bookingType ||
          filters.bookingType === "All Types" ||
          item.bookingType === filters.bookingType;

        const matchesPayment =
          !filters.paymentMethod ||
          filters.paymentMethod === "All Payments" ||
          item.paymentMethod === filters.paymentMethod;

        const matchesSearch =
          !q ||
          item.guestName.toLowerCase().includes(q) ||
          item.roomNumber.toLowerCase().includes(q) ||
          item.source.toLowerCase().includes(q) ||
          item.id.toLowerCase().includes(q);

        return matchesStatus && matchesType && matchesPayment && matchesSearch;
      })
      .map((item) => ({
        ...item,
        payout: computePayoutBreakdown(item, commissions),
      }));
  }

  async getBooking(id) {
    const found = await this.bookingRepository.findById(id);
    if (!found) {
      throw new NotFoundError(`Reservation ${id} not found`);
    }
    const property = await this.propertyRepository.getPrimary(found.propertyId);
    return {
      ...found,
      payout: computePayoutBreakdown(found, property?.channelCommissions),
    };
  }

  async createWalkIn(propertyId = "PROP-01", payload) {
    const property = await this.propertyRepository.getPrimary(propertyId);
    if (!property) throw new NotFoundError("Property profile not found");

    const cat =
      property.roomCategories.find((c) => c.id === payload.roomId) ||
      property.roomCategories[0];
    const assignedRoomNum =
      payload.roomNumber?.trim() || cat?.sampleRoomNumber || "104";

    const start = new Date(`${payload.checkInDate}T00:00:00Z`);
    const end = new Date(`${payload.checkOutDate}T00:00:00Z`);
    const nights = Math.max(
      1,
      Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) || 1
    );
    const totalNum = nights * (cat?.nightlyRate || 14500);

    const initials = payload.guestName
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || "")
      .join("");

    const id = await generateNextId(this.bookingRepository, "RES-", 2045);
    const numSuffix = id.replace("RES-", "");

    return this.bookingRepository.create({
      id,
      propertyId: property.id,
      initials: initials || "G",
      guestName: payload.guestName.trim(),
      guestEmail: payload.guestEmail || property.email || "guest@resortia.in",
      guestPhone: payload.guestPhone || "+91 98000 00000",
      unitId: payload.unitId || null,
      roomNumber: assignedRoomNum,
      roomTier: cat?.tier || "Suite",
      roomName: `${assignedRoomNum} · ${cat?.tier || "Suite"}`,
      roomCategory: cat?.name || "Lakeview Suite",
      dateRange: `${formatShortDate(payload.checkInDate)} – ${formatShortDate(
        payload.checkOutDate
      )}`,
      checkInDate: payload.checkInDate,
      checkOutDate: payload.checkOutDate,
      guestsCount: Number(payload.guestsCount) || 2,
      bookingType: "Walk-in",
      source: "Walk-in",
      otaReference: null,
      icalUid: `RESORTIA-${id}`,
      syncMode: "Manual",
      lastSyncedAt: null,
      needsGuestInfo: false,
      reviewStatus: "Verified",
      status: "Confirmed",
      paymentMethod: payload.paymentMethod === "Online" ? "Online" : "Cash",
      paymentReference:
        payload.paymentReference ||
        (payload.paymentMethod === "Online"
          ? `TXN-${numSuffix}`
          : `CASH-${numSuffix}`),
      totalAmount:
        payload.totalAmount || `₹${totalNum.toLocaleString("en-IN")}`,
      paymentStatus: payload.paymentStatus || "Paid",
      notes: payload.notes || "",
    });
  }

  async updateBooking(id, patch) {
    const existing = await this.bookingRepository.findById(id);
    if (!existing) throw new NotFoundError(`Reservation ${id} not found`);

    // Domain invariant: OTA reservations always remain Online payment
    const safePatch =
      existing.bookingType === "OTA"
        ? { ...patch, paymentMethod: "Online" }
        : { ...patch };

    if (safePatch.guestName) {
      safePatch.initials = safePatch.guestName
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() || "")
        .join("");
    }

    if (safePatch.roomNumber) {
      safePatch.roomName = `${safePatch.roomNumber} · ${existing.roomTier || "Suite"}`;
    }

    const nextIn = safePatch.checkInDate || existing.checkInDate;
    const nextOut = safePatch.checkOutDate || existing.checkOutDate;
    if (safePatch.checkInDate || safePatch.checkOutDate) {
      safePatch.dateRange = `${formatShortDate(nextIn)} – ${formatShortDate(
        nextOut
      )}`;
    }

    return this.bookingRepository.updateById(id, safePatch);
  }

  async deleteBooking(id) {
    const deleted = await this.bookingRepository.deleteById(id);
    if (!deleted) throw new NotFoundError(`Reservation ${id} not found`);
    return { deletedId: id };
  }

  async syncOtaChannels(propertyId = "PROP-01") {
    const property = await this.propertyRepository.getPrimary(propertyId);
    const existing = await this.bookingRepository.findAll({ propertyId });
    const refs = new Set(existing.map((b) => b.otaReference).filter(Boolean));
    const uids = new Set(existing.map((b) => b.icalUid).filter(Boolean));

    const incomingCandidates = [
      {
        guestName: "Vikram & Diya Gill",
        guestEmail: "vikram.gill@example.com",
        guestPhone: "+91 98114 55029",
        roomNumber: "106",
        roomTier: "Lakeview",
        roomCategory: "Lakeview Suite",
        checkInDate: "2026-11-30",
        checkOutDate: "2026-12-03",
        source: "Airbnb",
        otaReference: "AIR-993012",
        icalUid: "airbnb-993012@airbnb.com",
        totalAmount: "₹43,500",
        needsGuestInfo: false,
        reviewStatus: "Verified",
      },
      {
        guestName: "Neha Singhania",
        guestEmail: "neha.s@example.com",
        guestPhone: "+91 98760 11234",
        roomNumber: "209",
        roomTier: "Deluxe",
        roomCategory: "Deluxe Room",
        checkInDate: "2026-11-29",
        checkOutDate: "2026-12-01",
        source: "MakeMyTrip",
        otaReference: "MMT-642190",
        icalUid: "mmt-642190@makemytrip.com",
        totalAmount: "₹24,000",
        needsGuestInfo: false,
        reviewStatus: "Needs Review",
        syncNote: "Date amendment email detected — confirm check-out.",
      },
    ];

    const nextIncoming = incomingCandidates.find(
      (c) =>
        !c.icalUid.startsWith("RESORTIA-") &&
        !refs.has(c.otaReference) &&
        !uids.has(c.icalUid)
    );

    if (!nextIncoming) {
      return {
        syncedBooking: null,
        message: "All connected OTA feeds are already up to date.",
      };
    }

    const id = await generateNextId(this.bookingRepository, "RES-", 2045);
    const initials = nextIncoming.guestName
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() || "")
      .join("");

    const created = await this.bookingRepository.create({
      ...nextIncoming,
      id,
      propertyId: property?.id || propertyId,
      initials: initials || "OT",
      roomName: `${nextIncoming.roomNumber} · ${nextIncoming.roomTier}`,
      dateRange: `${formatShortDate(nextIncoming.checkInDate)} – ${formatShortDate(
        nextIncoming.checkOutDate
      )}`,
      bookingType: "OTA",
      syncMode: "Email + iCal",
      lastSyncedAt: "Just now",
      status: "Confirmed",
      paymentMethod: "Online",
      paymentStatus: "Paid",
      paymentReference: `${nextIncoming.source.toUpperCase().slice(0, 3)}-PREPAID`,
    });

    return {
      syncedBooking: created,
      message: `Synced ${created.id} (${created.guestName}) from ${created.source}.`,
    };
  }
}
