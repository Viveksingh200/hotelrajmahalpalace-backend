function addDaysIso(isoDate, deltaDays) {
  const base = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(base.getTime())) return isoDate;
  base.setUTCDate(base.getUTCDate() + deltaDays);
  return base.toISOString().slice(0, 10);
}

function isBookingActive(booking) {
  return (
    booking &&
    booking.status !== "Cancelled" &&
    booking.status !== "Checked Out"
  );
}

function doesBookingCoverDate(booking, dateIso) {
  if (!isBookingActive(booking) || !booking.checkInDate) return false;
  if (!booking.checkOutDate || booking.checkOutDate <= booking.checkInDate) {
    return booking.checkInDate === dateIso;
  }
  return dateIso >= booking.checkInDate && dateIso < booking.checkOutDate;
}

export class CalendarService {
  constructor(propertyRepository, bookingRepository) {
    this.propertyRepository = propertyRepository;
    this.bookingRepository = bookingRepository;
  }

  async getAvailabilityTimeline(
    propertyId = "PROP-01",
    { startDate = "2026-11-27", days = 14, categoryId = "ALL" }
  ) {
    const property = await this.propertyRepository.getPrimary(propertyId);
    const bookings = await this.bookingRepository.findAll({ propertyId });
    const activeBookings = bookings.filter(isBookingActive);

    const dates = Array.from({ length: days }, (_, idx) =>
      addDaysIso(startDate, idx)
    );

    const categories = property.roomCategories.filter(
      (cat) => categoryId === "ALL" || cat.id === categoryId
    );

    const totalRooms = property.roomCategories.reduce(
      (sum, c) => sum + (c.total || 0),
      0
    );
    const maintenanceRooms = property.roomCategories.reduce(
      (sum, c) => sum + (c.maintenance || 0),
      0
    );

    const dailyAvailability = dates.map((dateIso) => {
      const bookingsOnDate = activeBookings.filter((b) =>
        doesBookingCoverDate(b, dateIso)
      );
      return {
        date: dateIso,
        totalRooms,
        bookedRooms: bookingsOnDate.length,
        maintenanceRooms,
        availableRooms: Math.max(
          0,
          totalRooms - bookingsOnDate.length - maintenanceRooms
        ),
      };
    });

    return {
      propertyId: property.id,
      startDate,
      days,
      dailyAvailability,
      categories,
      bookings: activeBookings,
    };
  }
}
