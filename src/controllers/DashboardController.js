import { resolvePropertyId } from "../core/utils/propertyScope.js";

export class DashboardController {
  constructor(dashboardService) {
    this.dashboardService = dashboardService;
  }

  getOverview = async (req, res) => {
    const data = await this.dashboardService.getOverview(
      resolvePropertyId(req)
    );
    res.status(200).json({ success: true, data });
  };
}
