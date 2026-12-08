import { resolvePropertyId } from "../core/utils/propertyScope.js";

export class EmployeeController {
  constructor(employeeService) {
    this.employeeService = employeeService;
  }

  listEmployees = async (req, res) => {
    const data = await this.employeeService.listEmployees(
      resolvePropertyId(req),
      req.query
    );
    res.status(200).json({ success: true, data });
  };

  createEmployee = async (req, res) => {
    const created = await this.employeeService.createEmployee(
      resolvePropertyId(req),
      req.body
    );
    res.status(201).json({ success: true, data: created });
  };

  updateEmployee = async (req, res) => {
    const updated = await this.employeeService.updateEmployee(
      req.params.id,
      req.body
    );
    res.status(200).json({ success: true, data: updated });
  };

  markAttendance = async (req, res) => {
    const updated = await this.employeeService.markAttendance(
      req.params.id,
      req.body.status
    );
    res.status(200).json({ success: true, data: updated });
  };

  toggleSalaryStatus = async (req, res) => {
    const updated = await this.employeeService.toggleSalaryStatus(
      req.params.id,
      req.body?.salaryStatus
    );
    res.status(200).json({ success: true, data: updated });
  };

  deleteEmployee = async (req, res) => {
    const result = await this.employeeService.deleteEmployee(req.params.id);
    res.status(200).json({ success: true, data: result });
  };
}
