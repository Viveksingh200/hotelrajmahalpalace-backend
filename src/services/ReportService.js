import { NotFoundError } from "../core/errors/AppError.js";
import { generateNextId } from "../core/utils/idGenerator.js";
import { computePayoutBreakdown } from "./BookingService.js";

const BASE_PERIOD_STATS = {
  today: {
    label: "Today",
    restaurantRevenue: 24450,
    restaurantOrdersCount: 18,
    avgOrderValue: "₹1,358",
  },
  week: {
    label: "Last 7 Days",
    restaurantRevenue: 144150,
    restaurantOrdersCount: 112,
    avgOrderValue: "₹1,287",
  },
  month: {
    label: "This Month",
    restaurantRevenue: 294800,
    restaurantOrdersCount: 241,
    avgOrderValue: "₹1,223",
  },
};

export class ReportService {
  constructor(invoiceRepository, bookingRepository, propertyRepository) {
    this.invoiceRepository = invoiceRepository;
    this.bookingRepository = bookingRepository;
    this.propertyRepository = propertyRepository;
  }

  async getSummary(propertyId = "PROP-01", period = "month") {
    const property = await this.propertyRepository.getPrimary(propertyId);
    const bookings = await this.bookingRepository.findAll({ propertyId });
    const invoices = await this.invoiceRepository.findAll({ propertyId });

    let otaTotal = 0;
    let walkInCash = 0;
    let walkInOnline = 0;

    for (const b of bookings) {
      const { grossAmount } = computePayoutBreakdown(
        b,
        property?.channelCommissions
      );
      if (b.bookingType === "OTA") {
        otaTotal += grossAmount;
      } else if (b.paymentMethod === "Cash") {
        walkInCash += grossAmount;
      } else {
        walkInOnline += grossAmount;
      }
    }

    const stats = BASE_PERIOD_STATS[period] || BASE_PERIOD_STATS.month;

    return {
      period,
      label: stats.label,
      bookingRevenue: otaTotal + walkInCash + walkInOnline,
      restaurantRevenue: stats.restaurantRevenue,
      restaurantOrdersCount: stats.restaurantOrdersCount,
      avgOrderValue: stats.avgOrderValue,
      channelBreakdown: {
        otaTotal,
        walkInCash,
        walkInOnline,
        total: otaTotal + walkInCash + walkInOnline,
      },
      invoicesCount: invoices.length,
    };
  }

  async listInvoices(propertyId = "PROP-01", filters = {}) {
    const invoices = await this.invoiceRepository.findAll({ propertyId });
    const q = (filters.search || "").trim().toLowerCase();

    return invoices.filter((inv) => {
      const matchesType =
        !filters.type ||
        filters.type === "All" ||
        inv.type === filters.type ||
        inv.status === filters.type;
      const matchesSearch =
        !q ||
        inv.id.toLowerCase().includes(q) ||
        inv.customerName.toLowerCase().includes(q) ||
        inv.reference.toLowerCase().includes(q);
      return matchesType && matchesSearch;
    });
  }

  async createInvoice(propertyId = "PROP-01", payload) {
    const prefix = payload.type === "Booking" ? "INV-BKG-" : "INV-RST-";
    const id = await generateNextId(this.invoiceRepository, prefix, 409);

    const items = payload.items.map((item) => ({
      name: item.name,
      qty: Number(item.qty),
      rate: Number(item.rate),
      amount: Math.round(Number(item.qty) * Number(item.rate)),
    }));
    const subtotal = items.reduce((sum, i) => sum + i.amount, 0);
    const taxRate = Number(payload.taxRate ?? 5);
    const taxAmount = Math.round((subtotal * taxRate) / 100);
    const halfTax = taxRate / 2;

    return this.invoiceRepository.create({
      id,
      propertyId,
      type: payload.type,
      date: payload.date,
      time: payload.time,
      customerName: payload.customerName,
      reference: payload.reference,
      zone: payload.zone,
      paymentMethod: payload.paymentMethod,
      paymentRef: payload.paymentRef,
      status: payload.status,
      subtotal,
      taxLabel: `GST ${taxRate}% (CGST ${halfTax}% + SGST ${halfTax}%)`,
      taxAmount,
      totalAmount: subtotal + taxAmount,
      items,
    });
  }

  async toggleInvoicePaid(id) {
    const existing = await this.invoiceRepository.findById(id);
    if (!existing) throw new NotFoundError(`Invoice ${id} not found`);

    return this.invoiceRepository.updateById(id, {
      status: existing.status === "Paid" ? "Pending" : "Paid",
    });
  }
}
