export class DashboardService {
  constructor(
    propertyRepository,
    bookingRepository,
    callRepository,
    inventoryRepository,
    employeeRepository
  ) {
    this.propertyRepository = propertyRepository;
    this.bookingRepository = bookingRepository;
    this.callRepository = callRepository;
    this.inventoryRepository = inventoryRepository;
    this.employeeRepository = employeeRepository;
  }

  async getOverview(propertyId = "PROP-01") {
    const property = await this.propertyRepository.getPrimary(propertyId);
    const bookings = await this.bookingRepository.findAll({ propertyId });
    const calls = await this.callRepository.findAll({ propertyId });
    const stock = await this.inventoryRepository.findAll({ propertyId });
    const employees = await this.employeeRepository.findAll({ propertyId });

    const totalRooms = property?.totalRooms || 30;
    const occupiedRooms = property?.occupiedRooms || 0;
    const maintenanceRooms = property?.maintenanceRooms || 0;
    const reservedRooms = property?.reservedRooms || 0;
    const availableRooms = Math.max(
      0,
      totalRooms - occupiedRooms - maintenanceRooms - reservedRooms
    );

    return {
      propertyName: property?.name || "Resortia Resort",
      occupancy: {
        totalRooms,
        occupiedRooms,
        maintenanceRooms,
        reservedRooms,
        availableRooms,
        occupiedPercent:
          totalRooms > 0 ? Math.round((occupiedRooms / totalRooms) * 100) : 0,
      },
      counts: {
        bookings: bookings.length,
        needsActionBookings: bookings.filter(
          (b) => b.needsGuestInfo || b.reviewStatus === "Needs Review"
        ).length,
        missedCallsNeedCallback: calls.filter(
          (c) => c.callbackStatus === "Needs callback"
        ).length,
        lowStockItems: stock.filter((i) => i.currentStock < i.requiredQty)
          .length,
        presentEmployees: employees.filter((e) =>
          ["Present", "Late", "Half Day"].includes(e.attendanceToday)
        ).length,
      },
      recentBookings: bookings.slice(0, 6),
    };
  }
}
