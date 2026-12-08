import { NotFoundError } from "../core/errors/AppError.js";
import { generateNextId } from "../core/utils/idGenerator.js";

function formatShortDate(isoDate) {
  const parsed = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "2-digit",
    timeZone: "UTC",
  });
}

export class WebhookService {
  constructor(propertyRepository, bookingRepository, emailParserRegistry) {
    this.propertyRepository = propertyRepository;
    this.bookingRepository = bookingRepository;
    this.emailParserRegistry = emailParserRegistry;
  }

  async ingestOtaEmail(propertyId = "PROP-01", emailPayload) {
    const property = await this.propertyRepository.getPrimary(propertyId);
    if (!property) throw new NotFoundError("Property not found");

    const parsed = this.emailParserRegistry.parseEmail(emailPayload);
    const existing = await this.bookingRepository.findByOtaReference(
      parsed.otaReference,
      property.id
    );

    if (parsed.action === "CANCEL" && existing) {
      const cancelled = await this.bookingRepository.updateById(existing.id, {
        status: "Cancelled",
        lastSyncedAt: "Cancelled via email just now",
        syncNote: "Cancelled via OTA email ingestion; dates freed in .ics feed.",
      });
      return { action: "CANCELLED", booking: cancelled, parsed };
    }

    if (existing) {
      const amended = await this.bookingRepository.updateById(existing.id, {
        checkInDate: parsed.checkInDate,
        checkOutDate: parsed.checkOutDate,
        dateRange: `${formatShortDate(parsed.checkInDate)} – ${formatShortDate(
          parsed.checkOutDate
        )}`,
        reviewStatus: parsed.reviewStatus,
        syncNote: parsed.syncNote,
        lastSyncedAt: "Amended via email just now",
      });
      return { action: "UPDATED", booking: amended, parsed };
    }

    const id = await generateNextId(this.bookingRepository, "RES-", 2045);
    const cat = property.roomCategories[0];
    const initials = parsed.guestName
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || "")
      .join("");

    const created = await this.bookingRepository.create({
      id,
      propertyId: property.id,
      initials: initials || "OT",
      guestName: parsed.guestName,
      guestEmail: "",
      guestPhone: parsed.guestPhone || "",
      roomNumber: parsed.roomNumber,
      roomTier: cat?.tier || "Lakeview",
      roomName: `${parsed.roomNumber} · ${cat?.tier || "Lakeview"}`,
      roomCategory: cat?.name || "Lakeview Suite",
      dateRange: `${formatShortDate(parsed.checkInDate)} – ${formatShortDate(
        parsed.checkOutDate
      )}`,
      checkInDate: parsed.checkInDate,
      checkOutDate: parsed.checkOutDate,
      guestsCount: 2,
      bookingType: "OTA",
      source: parsed.source,
      otaReference: parsed.otaReference,
      icalUid: parsed.icalUid,
      syncMode: "Email + iCal",
      lastSyncedAt: "Just now",
      needsGuestInfo: parsed.needsGuestInfo,
      reviewStatus: parsed.reviewStatus,
      syncNote: parsed.syncNote,
      status: "Confirmed",
      paymentMethod: "Online",
      paymentReference: `${parsed.source.toUpperCase().slice(0, 3)}-EMAIL`,
      totalAmount:
        parsed.totalAmount ||
        `₹${((cat?.nightlyRate || 14500) * 2).toLocaleString("en-IN")}`,
      paymentStatus: "Paid",
      notes: parsed.syncNote,
    });

    await this.propertyRepository.updateById(property.id, {
      "syncConfig.forwardingEmailVerified": true,
      "syncConfig.lastSyncAt": "Email webhook just now",
    });

    return { action: "CREATED", booking: created, parsed };
  }
}
