import {
  redemptionStatus,
  type PrizeKey,
  type RedemptionStatus,
} from "@/lib/prize-redemptions";

export type AdminRedemptionRow = {
  id: string;
  name: string;
  phone: string;
  normalizedPhone: string;
  prizeKey: PrizeKey;
  expiresAt: string;
  redeemedAt: string | null;
  redeemedBy: string | null;
};

export type RedemptionFilters = {
  phoneQuery: string;
  prizeKey: PrizeKey | "all";
  status: RedemptionStatus | "all";
};

export function summarizeRedemptions(
  rows: AdminRedemptionRow[],
  now = new Date(),
) {
  return rows.reduce(
    (summary, row) => {
      summary[redemptionStatus(row, now)] += 1;
      return summary;
    },
    {
      total: rows.length,
      available: 0,
      redeemed: 0,
      expired: 0,
    },
  );
}

export function filterRedemptions(
  rows: AdminRedemptionRow[],
  filters: RedemptionFilters,
  now = new Date(),
) {
  const phoneQuery = filters.phoneQuery.replace(/\D/g, "");

  return rows.filter((row) => {
    const phoneMatches =
      !phoneQuery ||
      row.phone.replace(/\D/g, "").includes(phoneQuery) ||
      row.normalizedPhone.includes(phoneQuery);
    const prizeMatches =
      filters.prizeKey === "all" || row.prizeKey === filters.prizeKey;
    const statusMatches =
      filters.status === "all" ||
      redemptionStatus(row, now) === filters.status;
    return phoneMatches && prizeMatches && statusMatches;
  });
}
