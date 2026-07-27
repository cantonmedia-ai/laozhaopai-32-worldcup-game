import { describe, expect, it } from "vitest";
import {
  GENERAL_REDEMPTION_TERMS,
  PRIZE_CATALOG,
  PRIZE_EXPIRY_ISO,
  maskParticipantName,
  prizeKeyForRank,
  redemptionStatus,
} from "@/lib/prize-redemptions";

describe("prizeKeyForRank", () => {
  it.each([
    [1, "grand_prize"],
    [2, "grand_prize"],
    [3, "second_prize"],
    [5, "second_prize"],
    [6, "third_prize"],
    [55, "third_prize"],
    [56, "fourth_prize"],
    [105, "fourth_prize"],
    [106, "fifth_prize"],
    [135, "fifth_prize"],
    [136, "sixth_prize"],
    [153, "sixth_prize"],
    [154, "participant_reward"],
    [null, "participant_reward"],
  ] as const)("maps rank %s to %s", (rank, key) => {
    expect(prizeKeyForRank(rank)).toBe(key);
  });
});

describe("redemptionStatus", () => {
  it("returns redeemed after expiry when a redemption timestamp exists", () => {
    expect(
      redemptionStatus(
        { redeemedAt: "2026-08-01T00:00:00Z", expiresAt: PRIZE_EXPIRY_ISO },
        new Date("2026-10-01T00:00:00Z"),
      ),
    ).toBe("redeemed");
  });

  it("returns expired immediately after the deadline", () => {
    expect(
      redemptionStatus(
        { redeemedAt: null, expiresAt: PRIZE_EXPIRY_ISO },
        new Date("2026-09-30T16:00:00Z"),
      ),
    ).toBe("expired");
  });

  it("returns available at the deadline", () => {
    expect(
      redemptionStatus(
        { redeemedAt: null, expiresAt: PRIZE_EXPIRY_ISO },
        new Date(PRIZE_EXPIRY_ISO),
      ),
    ).toBe("available");
  });
});

it("defines all seven vouchers and their artwork", () => {
  expect(Object.values(PRIZE_CATALOG)).toHaveLength(7);
  expect(
    Object.values(PRIZE_CATALOG).every((prize) =>
      prize.image.startsWith("/assets/vouchers/"),
    ),
  ).toBe(true);
});

it("defines all six general redemption terms", () => {
  expect(GENERAL_REDEMPTION_TERMS).toHaveLength(6);
});

it("masks a participant name", () => {
  expect(maskParticipantName("Deric Tan")).toBe("D*******n");
});
