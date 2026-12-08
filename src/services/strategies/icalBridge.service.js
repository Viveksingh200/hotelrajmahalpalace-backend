function toIcsDate(isoDate) {
  return String(isoDate || "").replace(/-/g, "");
}

function fromIcsDate(raw) {
  const cleaned = String(raw || "").trim();
  const match = cleaned.match(/^(\d{4})(\d{2})(\d{2})/);
  if (!match) return null;
  return `${match[1]}-${match[2]}-${match[3]}`;
}

export class IcalBridgeService {
  generateRoomIcal({ property, unit, bookings = [] }) {
    const lines = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Resortia PMS//Room Calendar Sync//EN",
      "CALSCALE:GREGORIAN",
      `X-WR-CALNAME:${property?.name || "Resortia"} - ${unit?.label || "Room"}`,
    ];

    for (const booking of bookings) {
      if (
        booking.status === "Cancelled" ||
        booking.status === "Checked Out"
      ) {
        continue;
      }

      const uid = booking.icalUid || `RESORTIA-${booking.id}@resortia.app`;
      const dtStart = toIcsDate(booking.checkInDate);
      const dtEnd = toIcsDate(booking.checkOutDate || booking.checkInDate);
      if (!dtStart || !dtEnd) continue;

      lines.push(
        "BEGIN:VEVENT",
        `UID:${uid}`,
        `DTSTART;VALUE=DATE:${dtStart}`,
        `DTEND;VALUE=DATE:${dtEnd}`,
        `SUMMARY:Booked (${booking.source || "Walk-in"})`,
        `DESCRIPTION:Reservation ${booking.id} · ${unit?.label || booking.roomNumber}`,
        "STATUS:CONFIRMED",
        "END:VEVENT"
      );
    }

    lines.push("END:VCALENDAR");
    return `${lines.join("\r\n")}\r\n`;
  }

  parseInboundIcs(icsContent = "") {
    const raw = String(icsContent || "");
    if (!raw.includes("BEGIN:VCALENDAR")) {
      return {
        valid: false,
        reason: "Missing BEGIN:VCALENDAR header; ignoring to protect existing stays.",
        events: [],
        skippedEchoUids: [],
      };
    }

    const blocks = raw.split("BEGIN:VEVENT").slice(1);
    const events = [];
    const skippedEchoUids = [];

    for (const block of blocks) {
      const endIndex = block.indexOf("END:VEVENT");
      const content = endIndex >= 0 ? block.slice(0, endIndex) : block;
      const lines = content.split(/\r?\n/);

      let uid = "";
      let summary = "";
      let checkInDate = null;
      let checkOutDate = null;

      for (const line of lines) {
        if (line.startsWith("UID:")) {
          uid = line.slice(4).trim();
        } else if (line.startsWith("SUMMARY:")) {
          summary = line.slice(8).trim();
        } else if (line.startsWith("DTSTART")) {
          const val = line.split(":").slice(1).join(":");
          checkInDate = fromIcsDate(val);
        } else if (line.startsWith("DTEND")) {
          const val = line.split(":").slice(1).join(":");
          checkOutDate = fromIcsDate(val);
        }
      }

      // Loop prevention: never re-import our own outbound master feed events
      if (uid.toUpperCase().startsWith("RESORTIA-")) {
        skippedEchoUids.push(uid);
        continue;
      }

      if (checkInDate && checkOutDate) {
        events.push({
          uid: uid || `ext-${checkInDate}-${checkOutDate}`,
          summary: summary || "Booked",
          checkInDate,
          checkOutDate,
        });
      }
    }

    return {
      valid: true,
      events,
      skippedEchoUids,
    };
  }
}
