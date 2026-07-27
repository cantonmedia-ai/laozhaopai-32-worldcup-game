import { describe, expect, it } from "vitest";
import { mapRedeemResult } from "@/lib/prize-redemption-api";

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
