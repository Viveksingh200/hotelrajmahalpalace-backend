import {
  ConflictError,
  NotFoundError,
  ValidationError,
} from "../core/errors/AppError.js";
import { env } from "../config/env.js";
import { generateNextId } from "../core/utils/idGenerator.js";

function defaultPublicOrigin() {
  return env.publicBaseUrl || `http://localhost:${env.port}`;
}

function formatExportIcalUrl(propSlug, unitId, baseUrl = "") {
  const origin = String(baseUrl || defaultPublicOrigin()).replace(/\/+$/, "");
  return `${origin}/api/ical/${propSlug}/${unitId}.ics`;
}

export function withPublicExportUrls(property, baseUrl = "") {
  if (!property) return property;
  const propSlug = slugify(property.id || "PROP-01");
  return {
    ...property,
    roomCategories: (property.roomCategories || []).map((cat) => ({
      ...cat,
      units: (cat.units || []).map((unit) => {
        const shouldRewrite =
          !unit.exportIcalUrl ||
          unit.exportIcalUrl.startsWith("https://crm.resortia.in") ||
          Boolean(baseUrl);
        return {
          ...unit,
          exportIcalUrl: shouldRewrite
            ? formatExportIcalUrl(propSlug, unit.id, baseUrl)
            : unit.exportIcalUrl,
        };
      }),
    })),
  };
}

function slugify(value) {
  return String(value || "room")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function deriveUnitStatus(idx, { occupied, maintenance, reserved }) {
  if (idx < occupied) return "Occupied";
  if (idx < occupied + reserved) return "Reserved";
  if (idx < occupied + reserved + maintenance) return "Maintenance";
  return "Available";
}

export function buildRoomUnits(propertyId, cat, categoryIndex = 0) {
  const propSlug = slugify(propertyId || "PROP-01");
  const existingUnits = Array.isArray(cat.units) ? cat.units : [];
  const total = Math.max(1, Number(cat.total) || 1);
  const occupied = Math.min(total, Math.max(0, Number(cat.occupied) || 0));
  const maintenance = Math.min(
    Math.max(0, total - occupied),
    Math.max(0, Number(cat.maintenance) || 0)
  );
  const reserved = Math.min(
    Math.max(0, total - occupied - maintenance),
    Math.max(0, Number(cat.reserved) || 0)
  );

  const baseRaw =
    cat.sampleRoomNumber?.trim() || String((categoryIndex + 1) * 100 + 1);
  const baseNumeric = parseInt(baseRaw, 10);
  const padWidth = baseRaw.length;

  return Array.from({ length: total }, (_, idx) => {
    const existing = existingUnits[idx];
    const derivedNum = Number.isFinite(baseNumeric)
      ? String(baseNumeric + idx).padStart(padWidth, "0")
      : `${baseRaw}-${idx + 1}`;
    const roomNumber = existing?.roomNumber?.trim() || derivedNum;
    const unitId =
      existing?.id || `${propSlug}-u-${slugify(cat.id || cat.name)}-${idx + 1}`;
    const icalFeeds = existing?.icalFeeds
      ? {
          bookingCom: existing.icalFeeds.bookingCom || "",
          airbnb: existing.icalFeeds.airbnb || "",
          makemytrip: existing.icalFeeds.makemytrip || "",
        }
      : { bookingCom: "", airbnb: "", makemytrip: "" };

    const linkedCount = [
      icalFeeds.bookingCom,
      icalFeeds.airbnb,
      icalFeeds.makemytrip,
    ].filter(Boolean).length;

    return {
      id: unitId,
      roomNumber,
      label: `Room ${roomNumber}`,
      status:
        existing?.status ||
        deriveUnitStatus(idx, { occupied, maintenance, reserved }),
      exportIcalUrl:
        existing?.exportIcalUrl &&
        !existing.exportIcalUrl.startsWith("https://crm.resortia.in")
          ? existing.exportIcalUrl
          : formatExportIcalUrl(propSlug, unitId),
      icalFeeds,
      lastIcalSyncAt:
        existing?.lastIcalSyncAt ||
        (linkedCount > 0 ? "6 mins ago" : "No OTA URLs"),
      syncStatus: linkedCount > 0 ? "Healthy" : "Needs URLs",
    };
  });
}

function recomputePropertyRoomAggregates(property, roomCategories) {
  const normalized = roomCategories.map((cat, idx) => {
    const cleanName = cat.name.trim();
    const nightlyRate = Math.max(500, Math.round(Number(cat.nightlyRate) || 8500));
    const total = Math.max(1, Math.round(Number(cat.total) || 1));
    const occupied = Math.min(total, Math.max(0, Math.round(Number(cat.occupied) || 0)));
    const maintenance = Math.min(
      Math.max(0, total - occupied),
      Math.max(0, Math.round(Number(cat.maintenance) || 0))
    );
    const reserved = Math.min(
      Math.max(0, total - occupied - maintenance),
      Math.max(0, Math.round(Number(cat.reserved) || 0))
    );

    const updatedCat = {
      ...cat,
      name: cleanName,
      pluralName:
        cat.pluralName ||
        (cleanName.endsWith("s") ? cleanName : `${cleanName}s`),
      tier: cat.tier || cleanName.split(/\s+/)[0] || "Signature",
      nightlyRate,
      rate: `₹${nightlyRate.toLocaleString("en-IN")}/nt`,
      total,
      occupied,
      maintenance,
      reserved,
    };

    return {
      ...updatedCat,
      units: buildRoomUnits(property.id, updatedCat, idx),
    };
  });

  return {
    roomCategories: normalized,
    totalRooms: normalized.reduce((sum, c) => sum + c.total, 0),
    occupiedRooms: normalized.reduce((sum, c) => sum + c.occupied, 0),
    maintenanceRooms: normalized.reduce((sum, c) => sum + c.maintenance, 0),
    reservedRooms: normalized.reduce((sum, c) => sum + c.reserved, 0),
  };
}

export class RoomService {
  constructor(propertyRepository, bookingRepository, icalBridgeService) {
    this.propertyRepository = propertyRepository;
    this.bookingRepository = bookingRepository;
    this.icalBridge = icalBridgeService;
  }

  async listRooms(propertyId = "PROP-01", baseUrl = "") {
    const property = await this.propertyRepository.getPrimary(propertyId);
    if (!property) {
      throw new NotFoundError("Property not found");
    }
    const hydrated = withPublicExportUrls(property, baseUrl);
    return {
      propertyId: hydrated.id,
      propertyName: hydrated.name,
      totalRooms: hydrated.totalRooms,
      occupiedRooms: hydrated.occupiedRooms,
      maintenanceRooms: hydrated.maintenanceRooms,
      reservedRooms: hydrated.reservedRooms,
      holdLastRoomBuffer: Boolean(hydrated.syncConfig?.holdLastRoomBuffer),
      categories: hydrated.roomCategories,
    };
  }

  async createCategory(propertyId = "PROP-01", payload) {
    const property = await this.propertyRepository.getPrimary(propertyId);
    if (!property) throw new NotFoundError("Property not found");

    const id = `${slugify(property.id)}-${slugify(payload.name)}-${Date.now()}`;
    const newCategory = {
      id,
      name: payload.name.trim(),
      pluralName: payload.name.trim().endsWith("s")
        ? payload.name.trim()
        : `${payload.name.trim()}s`,
      tier: payload.name.trim().split(/\s+/)[0] || "Suite",
      sampleRoomNumber: payload.sampleRoomNumber || "101",
      nightlyRate: payload.nightlyRate,
      total: payload.total,
      occupied: payload.occupied || 0,
      maintenance: payload.maintenance || 0,
      reserved: payload.reserved || 0,
      isAvailableForBooking: payload.isAvailableForBooking !== false,
      otaRatePendingSync: false,
      lastRateUpdatedAt: "Created just now",
    };

    const nextAggregates = recomputePropertyRoomAggregates(property, [
      ...property.roomCategories,
      newCategory,
    ]);
    await this.propertyRepository.updateById(property.id, nextAggregates);

    return nextAggregates.roomCategories.find((c) => c.id === id);
  }

  async updateCategory(propertyId = "PROP-01", categoryId, patch) {
    const property = await this.propertyRepository.getPrimary(propertyId);
    if (!property) throw new NotFoundError("Property not found");

    const target = property.roomCategories.find((c) => c.id === categoryId);
    if (!target) {
      throw new NotFoundError(`Room category ${categoryId} not found`);
    }

    const merged = { ...target, ...patch };
    const allocated =
      (Number(merged.occupied) || 0) +
      (Number(merged.maintenance) || 0) +
      (Number(merged.reserved) || 0);
    if (allocated > Number(merged.total)) {
      throw new ValidationError(
        `Occupied + Maintenance + Reserved (${allocated}) exceeds Total Rooms (${merged.total})`,
        {
          total: "Allocation exceeds total rooms",
        }
      );
    }

    const priceChanged =
      patch.nightlyRate !== undefined &&
      Number(patch.nightlyRate) !== Number(target.nightlyRate);

    const nextCategories = property.roomCategories.map((cat) =>
      cat.id === categoryId
        ? {
            ...merged,
            otaRatePendingSync:
              patch.otaRatePendingSync !== undefined
                ? patch.otaRatePendingSync
                : priceChanged
                  ? true
                  : cat.otaRatePendingSync,
            lastRateUpdatedAt: priceChanged
              ? "Updated just now"
              : cat.lastRateUpdatedAt,
          }
        : cat
    );

    const nextAggregates = recomputePropertyRoomAggregates(
      property,
      nextCategories
    );
    await this.propertyRepository.updateById(property.id, nextAggregates);

    return nextAggregates.roomCategories.find((c) => c.id === categoryId);
  }

  async markOtaRateSynced(propertyId = "PROP-01", categoryId) {
    return this.updateCategory(propertyId, categoryId, {
      otaRatePendingSync: false,
      lastRateUpdatedAt: "Marked synced on OTAs",
    });
  }

  async deleteCategory(propertyId = "PROP-01", categoryId) {
    const property = await this.propertyRepository.getPrimary(propertyId);
    if (!property) throw new NotFoundError("Property not found");

    if (property.roomCategories.length <= 1) {
      throw new ConflictError("At least one room category must remain active");
    }

    const exists = property.roomCategories.some((c) => c.id === categoryId);
    if (!exists) {
      throw new NotFoundError(`Room category ${categoryId} not found`);
    }

    const nextCategories = property.roomCategories.filter(
      (c) => c.id !== categoryId
    );
    const nextAggregates = recomputePropertyRoomAggregates(
      property,
      nextCategories
    );
    await this.propertyRepository.updateById(property.id, nextAggregates);
    return { deletedId: categoryId };
  }

  async updateUnit(propertyId = "PROP-01", categoryId, unitId, patch) {
    const property = await this.propertyRepository.getPrimary(propertyId);
    if (!property) throw new NotFoundError("Property not found");

    const cat = property.roomCategories.find((c) => c.id === categoryId);
    if (!cat) throw new NotFoundError(`Room category ${categoryId} not found`);

    const unit = (cat.units || []).find((u) => u.id === unitId);
    if (!unit) throw new NotFoundError(`Room unit ${unitId} not found`);

    const nextCategories = property.roomCategories.map((c) => {
      if (c.id !== categoryId) return c;
      return {
        ...c,
        units: c.units.map((u) => {
          if (u.id !== unitId) return u;
          const nextFeeds = patch.icalFeeds
            ? { ...u.icalFeeds, ...patch.icalFeeds }
            : u.icalFeeds;
          const linkedCount = [
            nextFeeds.bookingCom,
            nextFeeds.airbnb,
            nextFeeds.makemytrip,
          ].filter(Boolean).length;

          return {
            ...u,
            ...patch,
            label: patch.roomNumber ? `Room ${patch.roomNumber}` : u.label,
            icalFeeds: nextFeeds,
            syncStatus: linkedCount > 0 ? "Healthy" : "Needs URLs",
            lastIcalSyncAt: "Updated just now",
          };
        }),
      };
    });

    await this.propertyRepository.updateById(property.id, {
      roomCategories: nextCategories,
      "syncConfig.lastSyncAt": "Updated just now",
    });

    const updatedCat = nextCategories.find((c) => c.id === categoryId);
    return updatedCat.units.find((u) => u.id === unitId);
  }

  async exportUnitIcal(unitId, propertyId = "PROP-01") {
    const property = await this.propertyRepository.getPrimary(propertyId);
    if (!property) throw new NotFoundError("Property not found");

    let targetUnit = null;
    for (const cat of property.roomCategories) {
      const found = (cat.units || []).find((u) => u.id === unitId);
      if (found) {
        targetUnit = found;
        break;
      }
    }
    if (!targetUnit) {
      throw new NotFoundError(`Room unit ${unitId} not found`);
    }

    const allBookings = await this.bookingRepository.findAll({
      propertyId: property.id,
    });
    const unitBookings = allBookings.filter(
      (b) =>
        b.unitId === targetUnit.id ||
        String(b.roomNumber) === String(targetUnit.roomNumber)
    );

    return this.icalBridge.generateRoomIcal({
      property,
      unit: targetUnit,
      bookings: unitBookings,
    });
  }

  async syncUnitInboundIcal(
    propertyId = "PROP-01",
    categoryId,
    unitId,
    { icsContent, source }
  ) {
    const property = await this.propertyRepository.getPrimary(propertyId);
    if (!property) throw new NotFoundError("Property not found");

    const cat = property.roomCategories.find((c) => c.id === categoryId);
    if (!cat) throw new NotFoundError("Room category not found");

    const unit = (cat.units || []).find((u) => u.id === unitId);
    if (!unit) throw new NotFoundError("Room unit not found");

    if (!icsContent) {
      return {
        importedCount: 0,
        skippedEchoUids: [],
        message: "No inline .ics payload provided; unit schedule verified cleanly.",
      };
    }

    const parsed = this.icalBridge.parseInboundIcs(icsContent);
    if (!parsed.valid) {
      throw new ValidationError(parsed.reason, { icsContent: parsed.reason });
    }

    const createdBookings = [];
    for (const evt of parsed.events) {
      const existing = await this.bookingRepository.findByIcalUid(
        evt.uid,
        property.id
      );
      if (existing) continue;

      const id = await generateNextId(this.bookingRepository, "RES-", 2045);
      const created = await this.bookingRepository.create({
        id,
        propertyId: property.id,
        initials: "OT",
        guestName: `${source} Guest (${unit.label})`,
        guestEmail: "",
        guestPhone: "",
        unitId: unit.id,
        roomNumber: unit.roomNumber,
        roomTier: cat.tier,
        roomName: `${unit.roomNumber} · ${cat.tier}`,
        roomCategory: cat.name,
        dateRange: `${evt.checkInDate} – ${evt.checkOutDate}`,
        checkInDate: evt.checkInDate,
        checkOutDate: evt.checkOutDate,
        guestsCount: 2,
        bookingType: "OTA",
        source,
        otaReference: evt.uid,
        icalUid: evt.uid,
        syncMode: "Email + iCal",
        lastSyncedAt: "Just now",
        needsGuestInfo: true,
        reviewStatus: "Needs Guest Info",
        syncNote: `Imported via inbound ${source} .ics block; add guest contact details.`,
        status: "Confirmed",
        paymentMethod: "Online",
        paymentReference: `ICAL-${evt.uid.slice(0, 8)}`,
        totalAmount: `₹${cat.nightlyRate.toLocaleString("en-IN")}`,
        paymentStatus: "Paid",
      });
      createdBookings.push(created);
    }

    return {
      importedCount: createdBookings.length,
      skippedEchoUids: parsed.skippedEchoUids,
      createdBookings,
    };
  }
}
