import { describe, expect, it } from "vitest";
import {
  filterRedemptions,
  summarizeRedemptions,
  type AdminRedemptionRow,
} from "@/lib/admin-redemptions";

const rows: AdminRedemptionRow[] = [
  {
    id: "1",
    name: "Available Player",
    phone: "012-345 6789",
    normalizedPhone: "60123456789",
    prizeKey: "grand_prize",
    expiresAt: "2026-09-30T15:59:59Z",
    redeemedAt: null,
    redeemedBy: null,
  },
  {
    id: "2",
    name: "Redeemed Player",
    phone: "0198765432",
    normalizedPhone: "60198765432",
    prizeKey: "participant_reward",
    expiresAt: "2026-09-30T15:59:59Z",
    redeemedAt: "2026-08-01T00:00:00Z",
    redeemedBy: "admin@example.com",
  },
  {
    id: "3",
    name: "Expired Player",
    phone: "0112233445",
    normalizedPhone: "60112233445",
    prizeKey: "fifth_prize",
    expiresAt: "2026-06-01T00:00:00Z",
    redeemedAt: null,
    redeemedBy: null,
  },
];

describe("summarizeRedemptions", () => {
  it("counts each redemption status", () => {
    expect(
      summarizeRedemptions(rows, new Date("2026-07-27T00:00:00Z")),
    ).toEqual({
      total: 3,
      available: 1,
      redeemed: 1,
      expired: 1,
    });
  });
});

describe("filterRedemptions", () => {
  const now = new Date("2026-07-27T00:00:00Z");

  it("searches by partial normalized phone number", () => {
    expect(
      filterRedemptions(
        rows,
        { phoneQuery: "8765", prizeKey: "all", status: "all" },
        now,
      ).map((row) => row.id),
    ).toEqual(["2"]);
  });

  it("filters by prize", () => {
    expect(
      filterRedemptions(
        rows,
        {
          phoneQuery: "",
          prizeKey: "participant_reward",
          status: "all",
        },
        now,
      ).map((row) => row.id),
    ).toEqual(["2"]);
  });

  it("filters by status", () => {
    expect(
      filterRedemptions(
        rows,
        { phoneQuery: "", prizeKey: "all", status: "expired" },
        now,
      ).map((row) => row.id),
    ).toEqual(["3"]);
  });
});
