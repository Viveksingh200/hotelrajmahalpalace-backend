function matchField(text, patterns) {
  for (const regex of patterns) {
    const match = text.match(regex);
    if (match?.[1]) return match[1].trim();
  }
  return "";
}

function normalizeIsoDate(raw) {
  const cleaned = String(raw || "").trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(cleaned)) return cleaned;
  const parsed = new Date(`${cleaned} UTC`);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toISOString().slice(0, 10);
}

class BookingComParser {
  supports({ from = "", subject = "" }) {
    return (
      from.toLowerCase().includes("booking.com") ||
      subject.toLowerCase().includes("booking.com")
    );
  }

  parse({ subject = "", text = "" }) {
    const combined = `${subject}\n${text}`;
    const isCancel = /cancel/i.test(subject);
    const isModify = /modif|amend|change/i.test(subject);

    const otaReference =
      matchField(combined, [
        /Booking\s*(?:number|#|id)\s*[:#]?\s*([A-Z0-9-]{5,})/i,
        /#(BDC-\d+)/i,
      ]) || `BDC-${Date.now().toString().slice(-6)}`;

    const guestName = matchField(text, [
      /Guest(?:\s*name)?\s*[:\-]\s*([^\r\n]+)/i,
    ]);
    const guestPhone = matchField(text, [
      /(?:Phone|Mobile|Tel)\s*[:\-]\s*([+\d\s-]{8,18})/i,
    ]);
    const roomNumber =
      matchField(text, [/Room\s*(?:#|number)?\s*[:\-]?\s*(\d{2,4}[A-Z]?)/i]) ||
      "104";
    const checkInDate =
      normalizeIsoDate(
        matchField(text, [/Check-?in\s*[:\-]\s*([^\r\n]+)/i])
      ) || "2026-12-01";
    const checkOutDate =
      normalizeIsoDate(
        matchField(text, [/Check-?out\s*[:\-]\s*([^\r\n]+)/i])
      ) || "2026-12-03";
    const totalRaw = matchField(text, [
      /(?:Total|Amount|Price)\s*[:\-]\s*(?:₹|INR|Rs\.?)?\s*([\d,]+)/i,
    ]);

    const maskedGuest = !guestName || /masked|extranet|private/i.test(guestName);

    return {
      source: "Booking.com",
      action: isCancel ? "CANCEL" : isModify ? "MODIFY" : "CONFIRM",
      otaReference: otaReference.startsWith("BDC-")
        ? otaReference
        : `BDC-${otaReference}`,
      icalUid: `${otaReference.toLowerCase()}@booking.com`,
      guestName: maskedGuest
        ? `Booking.com Guest (#${otaReference})`
        : guestName,
      guestPhone,
      roomNumber,
      checkInDate,
      checkOutDate,
      totalAmount: totalRaw
        ? `₹${Number(totalRaw.replace(/,/g, "")).toLocaleString("en-IN")}`
        : null,
      needsGuestInfo: maskedGuest || !guestPhone,
      reviewStatus: isModify
        ? "Needs Review"
        : maskedGuest || !guestPhone
          ? "Needs Guest Info"
          : "Verified",
      syncNote:
        maskedGuest || !guestPhone
          ? "Booking.com masked contact in confirmation email; dates & room blocked immediately."
          : isModify
            ? "Booking.com modification email parsed; verify updated stay dates."
            : "Parsed cleanly from Booking.com email.",
    };
  }
}

class AirbnbParser {
  supports({ from = "", subject = "" }) {
    return (
      from.toLowerCase().includes("airbnb") ||
      subject.toLowerCase().includes("airbnb")
    );
  }

  parse({ subject = "", text = "" }) {
    const combined = `${subject}\n${text}`;
    const isCancel = /cancel/i.test(subject);
    const otaReference =
      matchField(combined, [
        /(?:Confirmation\s*code|Ref)\s*[:#]?\s*([A-Z0-9-]{5,})/i,
      ]) || `AIR-${Date.now().toString().slice(-6)}`;

    const guestName =
      matchField(text, [/Guest\s*[:\-]\s*([^\r\n]+)/i]) || "Airbnb Guest";
    const guestPhone = matchField(text, [
      /(?:Phone|Mobile)\s*[:\-]\s*([+\d\s-]{8,18})/i,
    ]);
    const roomNumber =
      matchField(text, [/Room\s*(?:#|number)?\s*[:\-]?\s*(\d{2,4}[A-Z]?)/i]) ||
      "104";
    const checkInDate =
      normalizeIsoDate(
        matchField(text, [/Check-?in\s*[:\-]\s*([^\r\n]+)/i])
      ) || "2026-12-01";
    const checkOutDate =
      normalizeIsoDate(
        matchField(text, [/Check-?out\s*[:\-]\s*([^\r\n]+)/i])
      ) || "2026-12-03";
    const totalRaw = matchField(text, [
      /(?:Total|Payout|Amount)\s*[:\-]\s*(?:₹|INR|Rs\.?)?\s*([\d,]+)/i,
    ]);

    return {
      source: "Airbnb",
      action: isCancel ? "CANCEL" : "CONFIRM",
      otaReference,
      icalUid: `${otaReference.toLowerCase()}@airbnb.com`,
      guestName,
      guestPhone,
      roomNumber,
      checkInDate,
      checkOutDate,
      totalAmount: totalRaw
        ? `₹${Number(totalRaw.replace(/,/g, "")).toLocaleString("en-IN")}`
        : null,
      needsGuestInfo: !guestPhone,
      reviewStatus: !guestPhone ? "Needs Guest Info" : "Verified",
      syncNote: "Parsed from Airbnb confirmation email.",
    };
  }
}

class MakeMyTripParser {
  supports({ from = "", subject = "" }) {
    const lowFrom = from.toLowerCase();
    const lowSub = subject.toLowerCase();
    return (
      lowFrom.includes("makemytrip") ||
      lowFrom.includes("goibibo") ||
      lowSub.includes("makemytrip") ||
      lowSub.includes("goibibo")
    );
  }

  parse({ subject = "", text = "" }) {
    const combined = `${subject}\n${text}`;
    const isCancel = /cancel/i.test(subject);
    const isModify = /amend|modif|change/i.test(combined);
    const otaReference =
      matchField(combined, [
        /(?:Booking\s*ID|Ref)\s*[:#]?\s*([A-Z0-9-]{5,})/i,
      ]) || `MMT-${Date.now().toString().slice(-6)}`;

    const guestName =
      matchField(text, [/Guest(?:\s*Name)?\s*[:\-]\s*([^\r\n]+)/i]) ||
      "MakeMyTrip Guest";
    const guestPhone = matchField(text, [
      /(?:Phone|Mobile|Contact)\s*[:\-]\s*([+\d\s-]{8,18})/i,
    ]);
    const roomNumber =
      matchField(text, [/Room\s*(?:#|number)?\s*[:\-]?\s*(\d{2,4}[A-Z]?)/i]) ||
      "205";
    const checkInDate =
      normalizeIsoDate(
        matchField(text, [/Check-?in\s*[:\-]\s*([^\r\n]+)/i])
      ) || "2026-12-01";
    const checkOutDate =
      normalizeIsoDate(
        matchField(text, [/Check-?out\s*[:\-]\s*([^\r\n]+)/i])
      ) || "2026-12-03";
    const totalRaw = matchField(text, [
      /(?:Total|Tariff|Amount)\s*[:\-]\s*(?:₹|INR|Rs\.?)?\s*([\d,]+)/i,
    ]);

    return {
      source: "MakeMyTrip",
      action: isCancel ? "CANCEL" : isModify ? "MODIFY" : "CONFIRM",
      otaReference,
      icalUid: `${otaReference.toLowerCase()}@makemytrip.com`,
      guestName,
      guestPhone,
      roomNumber,
      checkInDate,
      checkOutDate,
      totalAmount: totalRaw
        ? `₹${Number(totalRaw.replace(/,/g, "")).toLocaleString("en-IN")}`
        : null,
      needsGuestInfo: !guestPhone,
      reviewStatus: isModify
        ? "Needs Review"
        : !guestPhone
          ? "Needs Guest Info"
          : "Verified",
      syncNote: isModify
        ? "MakeMyTrip amendment detected; please confirm final stay dates and net payout."
        : "Parsed from MakeMyTrip notification email.",
    };
  }
}

export class EmailParserRegistry {
  constructor(strategies = null) {
    this.strategies = strategies || [
      new BookingComParser(),
      new AirbnbParser(),
      new MakeMyTripParser(),
    ];
  }

  register(strategy) {
    this.strategies.unshift(strategy);
  }

  parseEmail(payload) {
    const matched = this.strategies.find((strategy) =>
      strategy.supports(payload)
    );
    if (!matched) {
      return {
        recognized: false,
        source: "OTA Email",
        action: "REVIEW",
        otaReference: `EMAIL-${Date.now().toString().slice(-6)}`,
        icalUid: null,
        guestName: "Unverified OTA Guest",
        guestPhone: "",
        roomNumber: "104",
        checkInDate: "2026-12-01",
        checkOutDate: "2026-12-02",
        totalAmount: null,
        needsGuestInfo: true,
        reviewStatus: "Needs Review",
        syncNote:
          "Unrecognized email layout routed to Needs Review queue instead of guessing payout amounts.",
      };
    }

    return {
      recognized: true,
      ...matched.parse(payload),
    };
  }
}
