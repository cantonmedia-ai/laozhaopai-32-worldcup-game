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
