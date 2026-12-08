import { resolvePropertyId } from "../core/utils/propertyScope.js";

export class BookingController {
  constructor(bookingService) {
    this.bookingService = bookingService;
  }

  listBookings = async (req, res) => {
    const bookings = await this.bookingService.listBookings(
      resolvePropertyId(req),
      req.query
    );
    res.status(200).json({ success: true, data: bookings });
  };

  getBooking = async (req, res) => {
    const booking = await this.bookingService.getBooking(req.params.id);
    res.status(200).json({ success: true, data: booking });
  };

  createWalkIn = async (req, res) => {
    const created = await this.bookingService.createWalkIn(
      resolvePropertyId(req),
      req.body
    );
    res.status(201).json({ success: true, data: created });
  };

  updateBooking = async (req, res) => {
    const updated = await this.bookingService.updateBooking(
      req.params.id,
      req.body
    );
    res.status(200).json({ success: true, data: updated });
  };

  deleteBooking = async (req, res) => {
    const result = await this.bookingService.deleteBooking(req.params.id);
    res.status(200).json({ success: true, data: result });
  };

  syncOtaChannels = async (req, res) => {
    const result = await this.bookingService.syncOtaChannels(
      resolvePropertyId(req)
    );
    res.status(200).json({ success: true, data: result });
  };
}
