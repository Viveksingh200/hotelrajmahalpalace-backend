import { NotFoundError } from "../core/errors/AppError.js";
import { generateNextId } from "../core/utils/idGenerator.js";

function computeInitials(name) {
  const result = String(name || "")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || "")
    .join("");
  return result || "ST";
}

export class EmployeeService {
  constructor(employeeRepository) {
    this.employeeRepository = employeeRepository;
  }

  async listEmployees(propertyId = "PROP-01", filters = {}) {
    const employees = await this.employeeRepository.findAll({ propertyId });
    const q = (filters.search || "").trim().toLowerCase();

    const filtered = employees.filter((emp) => {
      const tab = filters.tab || "All Staff";
      let matchesTab = true;
      if (tab === "Present") {
        matchesTab = ["Present", "Late", "Half Day"].includes(
          emp.attendanceToday
        );
      } else if (tab === "Absent / Leave") {
        matchesTab = ["Absent", "On Leave"].includes(emp.attendanceToday);
      } else if (tab !== "All Staff") {
        matchesTab = emp.department === tab;
      }

      const matchesQuery =
        !q ||
        emp.name.toLowerCase().includes(q) ||
        emp.roleTitle.toLowerCase().includes(q) ||
        emp.duties.toLowerCase().includes(q) ||
        emp.department.toLowerCase().includes(q) ||
        emp.phone.toLowerCase().includes(q);

      return matchesTab && matchesQuery;
    });

    return {
      metrics: {
        total: employees.length,
        present: employees.filter((e) =>
          ["Present", "Late", "Half Day"].includes(e.attendanceToday)
        ).length,
        absentOrLeave: employees.filter((e) =>
          ["Absent", "On Leave"].includes(e.attendanceToday)
        ).length,
        totalPayroll: employees.reduce(
          (sum, emp) => sum + (Number(emp.monthlySalary) || 0),
          0
        ),
        pendingSalaries: employees.filter((e) => e.salaryStatus !== "Paid")
          .length,
      },
      employees: filtered,
    };
  }

  async createEmployee(propertyId = "PROP-01", payload) {
    const id = await generateNextId(this.employeeRepository, "EMP-", 0, 3);
    const isAbsentLike = ["Absent", "On Leave"].includes(
      payload.attendanceToday
    );

    return this.employeeRepository.create({
      ...payload,
      id,
      propertyId,
      initials: computeInitials(payload.name),
      email: payload.email || "staff@resortia.in",
      checkInTime: isAbsentLike ? "—" : "09:00 AM",
      daysPresent: isAbsentLike ? 0 : 1,
      workingDays: 1,
    });
  }

  async updateEmployee(id, patch) {
    const existing = await this.employeeRepository.findById(id);
    if (!existing) throw new NotFoundError(`Employee ${id} not found`);

    const nextPatch = { ...patch };
    if (patch.name) {
      nextPatch.initials = computeInitials(patch.name);
    }
    return this.employeeRepository.updateById(id, nextPatch);
  }

  async markAttendance(id, status) {
    const existing = await this.employeeRepository.findById(id);
    if (!existing) throw new NotFoundError(`Employee ${id} not found`);

    const wasPresent = ["Present", "Late", "Half Day"].includes(
      existing.attendanceToday
    );
    const isPresent = ["Present", "Late", "Half Day"].includes(status);

    let nextDaysPresent = existing.daysPresent;
    if (!wasPresent && isPresent) {
      nextDaysPresent = Math.min(existing.workingDays, existing.daysPresent + 1);
    } else if (wasPresent && !isPresent) {
      nextDaysPresent = Math.max(0, existing.daysPresent - 1);
    }

    const nowTime = new Date().toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
    });

    return this.employeeRepository.updateById(id, {
      attendanceToday: status,
      checkInTime: isPresent
        ? existing.checkInTime === "—"
          ? nowTime
          : existing.checkInTime
        : "—",
      daysPresent: nextDaysPresent,
    });
  }

  async toggleSalaryStatus(id, explicitStatus) {
    const existing = await this.employeeRepository.findById(id);
    if (!existing) throw new NotFoundError(`Employee ${id} not found`);

    const nextStatus =
      explicitStatus ||
      (existing.salaryStatus === "Paid" ? "Pending" : "Paid");

    return this.employeeRepository.updateById(id, {
      salaryStatus: nextStatus,
    });
  }

  async deleteEmployee(id) {
    const deleted = await this.employeeRepository.deleteById(id);
    if (!deleted) throw new NotFoundError(`Employee ${id} not found`);
    return { deletedId: id };
  }
}
