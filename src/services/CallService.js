import { NotFoundError } from "../core/errors/AppError.js";

export class CallService {
  constructor(callRepository) {
    this.callRepository = callRepository;
  }

  async listCalls(propertyId = "PROP-01", filters = {}) {
    const calls = await this.callRepository.findAll({ propertyId });
    const q = (filters.search || "").trim().toLowerCase();

    const filtered = calls.filter((call) => {
      const tab = filters.tab || "All";
      const matchesTab =
        tab === "All" ||
        (tab === "Needs callback"
          ? call.callbackStatus === "Needs callback"
          : call.type === tab);

      const matchesSearch =
        !q ||
        call.callerName.toLowerCase().includes(q) ||
        call.phone.toLowerCase().includes(q) ||
        (call.summary || "").toLowerCase().includes(q);

      return matchesTab && matchesSearch;
    });

    return {
      counts: {
        total: calls.length,
        missed: calls.filter((c) => c.type === "Missed").length,
        incoming: calls.filter((c) => c.type === "Incoming").length,
        outgoing: calls.filter((c) => c.type === "Outgoing").length,
        needsCallback: calls.filter(
          (c) => c.callbackStatus === "Needs callback"
        ).length,
      },
      calls: filtered,
    };
  }

  async updateCall(id, patch) {
    const updated = await this.callRepository.updateById(id, patch);
    if (!updated) throw new NotFoundError(`Call record ${id} not found`);
    return updated;
  }
}
