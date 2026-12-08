import { resolvePropertyId } from "../core/utils/propertyScope.js";

export class CalendarController {
  constructor(calendarService) {
    this.calendarService = calendarService;
  }

  getTimeline = async (req, res) => {
    const data = await this.calendarService.getAvailabilityTimeline(
      resolvePropertyId(req),
      req.query
    );
    res.status(200).json({ success: true, data });
  };
}
