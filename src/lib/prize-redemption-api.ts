export type RedeemOutcome =
  | "redeemed"
  | "already_redeemed"
  | "expired"
  | "not_found";

export type RedeemDatabaseResult = {
  outcome: RedeemOutcome;
  redeemed_at: string | null;
};

export type RedeemHttpResult = {
  ok: boolean;
  status: 200 | 404 | 409;
  redeemedAt: string | null;
  message: string;
};

export function mapRedeemResult(result: RedeemDatabaseResult): RedeemHttpResult {
  if (result.outcome === "redeemed") {
    return {
      ok: true,
      status: 200,
      redeemedAt: result.redeemed_at,
      message: "Prize redeemed successfully.",
    };
  }

  if (result.outcome === "already_redeemed") {
    return {
      ok: false,
      status: 409,
      redeemedAt: result.redeemed_at,
      message: "This prize has already been redeemed.",
    };
  }

  if (result.outcome === "expired") {
    return {
      ok: false,
      status: 409,
      redeemedAt: null,
      message: "This prize has expired.",
    };
  }

  return {
    ok: false,
    status: 404,
    redeemedAt: null,
    message: "Prize record not found.",
  };
}

export function toPublicPrizeResult(input: {
  name: string;
  email?: string | null;
  whatsapp?: string;
  prizeKey: PrizeKey;
  redeemedAt: string | null;
  expiresAt: string;
}): PublicPrizeResult {
  return {
    name: maskParticipantName(input.name),
    prizeKey: input.prizeKey,
    prize: PRIZE_CATALOG[input.prizeKey],
    status: redemptionStatus({
      redeemedAt: input.redeemedAt,
      expiresAt: input.expiresAt,
    }),
    redeemedAt: input.redeemedAt,
    expiresAt: input.expiresAt,
  };
}

export function isValidRedemptionId(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value,
  );
}
import {
  PRIZE_CATALOG,
  maskParticipantName,
  redemptionStatus,
  type PrizeKey,
  type PublicPrizeResult,
} from "@/lib/prize-redemptions";
