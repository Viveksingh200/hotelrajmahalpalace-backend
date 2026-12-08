import { ConflictError, NotFoundError } from "../core/errors/AppError.js";
import { generateNextId } from "../core/utils/idGenerator.js";
import { computePayoutBreakdown } from "./BookingService.js";

const PRIOR_WALKIN_CASH_TOTAL = 74500;

function getBookingChannelKey(booking) {
  if (booking.bookingType === "Walk-in") {
    return booking.paymentMethod === "Cash"
      ? "Walk-in Cash"
      : "Walk-in Online";
  }
  return booking.source || "Booking.com";
}

export class AccountService {
  constructor(bankAccountRepository, bookingRepository, propertyRepository) {
    this.bankAccountRepository = bankAccountRepository;
    this.bookingRepository = bookingRepository;
    this.propertyRepository = propertyRepository;
  }

  async getAccountSummary(propertyId = "PROP-01", payoutMode = "net") {
    const property = await this.propertyRepository.getPrimary(propertyId);
    const accounts = await this.bankAccountRepository.findAll({ propertyId });
    const bookings = await this.bookingRepository.findAll({ propertyId });
    const commissions = property?.channelCommissions || {};

    const grossByChannel = {};
    const netByChannel = {};
    let totalOtaCommission = 0;

    for (const booking of bookings) {
      const channel = getBookingChannelKey(booking);
      const payout = computePayoutBreakdown(booking, commissions);
      grossByChannel[channel] =
        (grossByChannel[channel] || 0) + payout.grossAmount;
      netByChannel[channel] = (netByChannel[channel] || 0) + payout.netPayout;
      totalOtaCommission += payout.commissionAmount;
    }

    const activeTotals = payoutMode === "gross" ? grossByChannel : netByChannel;
    const enrichedAccounts = accounts.map((acc) => {
      const priorMap = acc.priorSettledByApp || {};
      const appBreakdown = (acc.attachedApps || []).map((app) => ({
        app,
        total: (Number(priorMap[app]) || 0) + (activeTotals[app] || 0),
      }));
      const totalEarned = appBreakdown.reduce(
        (sum, item) => sum + item.total,
        0
      );
      return {
        ...acc,
        appBreakdown,
        totalEarned,
      };
    });

    const walkInCashTotal =
      (propertyId === "PROP-01" ? PRIOR_WALKIN_CASH_TOTAL : 0) +
      (activeTotals["Walk-in Cash"] || 0);
    const walkInOnlineBase = accounts.reduce(
      (sum, acc) => sum + (Number(acc.priorSettledByApp?.["Walk-in Online"]) || 0),
      0
    );
    const walkInOnlineTotal =
      walkInOnlineBase + (activeTotals["Walk-in Online"] || 0);
    const walkInTotal = walkInCashTotal + walkInOnlineTotal;

    const totalBankEarned = enrichedAccounts.reduce(
      (sum, acc) => sum + acc.totalEarned,
      0
    );
    const otaBankTotal = Math.max(0, totalBankEarned - walkInOnlineTotal);
    const grandTotalEarned = totalBankEarned + walkInCashTotal;

    return {
      payoutMode,
      accounts: enrichedAccounts,
      summary: {
        walkInCashTotal,
        walkInOnlineTotal,
        walkInTotal,
        otaBankTotal,
        totalBankEarned,
        grandTotalEarned,
        totalOtaCommission,
      },
    };
  }

  async createAccount(propertyId = "PROP-01", payload) {
    const id = await generateNextId(this.bankAccountRepository, "BNK-", 0, 2);

    await this.bankAccountRepository.stripAppOwnershipAndPrimary({
      propertyId,
      attachedApps: payload.attachedApps || [],
      clearPrimary: Boolean(payload.isPrimary),
    });

    return this.bankAccountRepository.create({
      ...payload,
      id,
      propertyId,
      priorSettledByApp: {},
    });
  }

  async updateAccount(id, patch) {
    const existing = await this.bankAccountRepository.findById(id);
    if (!existing) throw new NotFoundError(`Bank account ${id} not found`);

    await this.bankAccountRepository.stripAppOwnershipAndPrimary({
      propertyId: existing.propertyId,
      excludeAccountId: id,
      attachedApps: patch.attachedApps || [],
      clearPrimary: Boolean(patch.isPrimary),
    });

    return this.bankAccountRepository.updateById(id, patch);
  }

  async deleteAccount(id) {
    const existing = await this.bankAccountRepository.findById(id);
    if (!existing) throw new NotFoundError(`Bank account ${id} not found`);

    const count = await this.bankAccountRepository.count({
      propertyId: existing.propertyId,
    });
    if (count <= 1) {
      throw new ConflictError("At least one bank account must stay connected");
    }

    await this.bankAccountRepository.deleteById(id);
    return { deletedId: id };
  }
}
