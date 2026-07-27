import { describe, expect, it } from "vitest";
import {
  initialLookupState,
  lookupReducer,
} from "@/lib/prize-lookup-state";
import {
  PRIZE_CATALOG,
  PRIZE_EXPIRY_ISO,
  type PublicPrizeResult,
} from "@/lib/prize-redemptions";

const result: PublicPrizeResult = {
  name: "D*******n",
  prizeKey: "participant_reward",
  prize: PRIZE_CATALOG.participant_reward,
  status: "available",
  redeemedAt: null,
  expiresAt: PRIZE_EXPIRY_ISO,
};

describe("lookupReducer", () => {
  it("moves from idle to loading", () => {
    expect(lookupReducer(initialLookupState, { type: "submit" })).toEqual({
      status: "loading",
      message: "",
      result: null,
    });
  });

  it("stores a successful lookup result", () => {
    expect(
      lookupReducer(initialLookupState, { type: "success", result }),
    ).toEqual({
      status: "found",
      message: "",
      result,
    });
  });

  it.each([
    ["not_found", "No prize found"],
    ["rate_limited", "Try again later"],
    ["server_error", "Unable to check"],
    ["validation_error", "Enter a valid number"],
  ] as const)("stores the %s error state", (status, message) => {
    expect(lookupReducer(initialLookupState, { type: status, message })).toEqual({
      status,
      message,
      result: null,
    });
  });
});
