import { BaseRepository } from "./BaseRepository.js";
import { BookingModel } from "../models/Booking.model.js";

export class BookingRepository extends BaseRepository {
  constructor() {
    super(BookingModel);
  }

  async findByOtaReference(otaReference, propertyId = "PROP-01") {
    if (!otaReference) return null;
    return this.findOne({ otaReference, propertyId });
  }

  async findByIcalUid(icalUid, propertyId = "PROP-01") {
    if (!icalUid) return null;
    return this.findOne({ icalUid, propertyId });
  }
}
