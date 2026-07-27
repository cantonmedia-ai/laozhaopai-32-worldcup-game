import { describe, expect, it } from "vitest";
import {
  isValidRedemptionId,
  mapRedeemResult,
  toPublicPrizeResult,
} from "@/lib/prize-redemption-api";
import { buildRateLimitFingerprint } from "@/lib/prize-lookup-fingerprint";
import { PRIZE_EXPIRY_ISO } from "@/lib/prize-redemptions";

describe("mapRedeemResult", () => {
  it("maps a successful database redemption", () => {
    expect(
      mapRedeemResult({
        outcome: "redeemed",
        redeemed_at: "2026-08-01T01:00:00Z",
      }),
    ).toEqual({
      ok: true,
      status: 200,
      redeemedAt: "2026-08-01T01:00:00Z",
      message: "Prize redeemed successfully.",
    });
  });

  it.each([
    ["already_redeemed", 409, "This prize has already been redeemed."],
    ["expired", 409, "This prize has expired."],
    ["not_found", 404, "Prize record not found."],
  ] as const)("maps %s to HTTP %i", (outcome, status, message) => {
    expect(mapRedeemResult({ outcome, redeemed_at: null })).toEqual({
      ok: false,
      status,
      redeemedAt: null,
      message,
    });
  });
});

describe("toPublicPrizeResult", () => {
  it("returns the full registered name without exposing contact details", () => {
    const result = toPublicPrizeResult({
      name: "Deric Tan",
      email: "private@example.com",
      whatsapp: "60123456789",
      prizeKey: "fifth_prize",
      redeemedAt: null,
      expiresAt: PRIZE_EXPIRY_ISO,
    });

    expect(result.name).toBe("Deric Tan");
    expect(result.prizeKey).toBe("fifth_prize");
    expect(result.status).toBe("available");
    expect(result).not.toHaveProperty("email");
    expect(result).not.toHaveProperty("whatsapp");
  });
});

it("hashes rate-limit identity without retaining the raw IP", () => {
  const fingerprint = buildRateLimitFingerprint("203.0.113.10", "test-agent");
  expect(fingerprint).toHaveLength(64);
  expect(fingerprint).not.toContain("203.0.113.10");
  expect(fingerprint).toBe(
    buildRateLimitFingerprint("203.0.113.10", "test-agent"),
  );
});

describe("isValidRedemptionId", () => {
  it("accepts a UUID redemption ID", () => {
    expect(isValidRedemptionId("6f2f9ba7-9ad0-4f13-a78e-d6f22f860fd0")).toBe(
      true,
    );
  });

  it("rejects missing or malformed redemption IDs", () => {
    expect(isValidRedemptionId("")).toBe(false);
    expect(isValidRedemptionId("not-a-uuid")).toBe(false);
  });
});
