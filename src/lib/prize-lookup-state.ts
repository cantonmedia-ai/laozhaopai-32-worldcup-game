import type { PublicPrizeResult } from "@/lib/prize-redemptions";

export type LookupStatus =
  | "idle"
  | "loading"
  | "found"
  | "not_found"
  | "rate_limited"
  | "server_error"
  | "validation_error";

export type LookupState = {
  status: LookupStatus;
  message: string;
  result: PublicPrizeResult | null;
};

export type LookupAction =
  | { type: "submit" }
  | { type: "success"; result: PublicPrizeResult }
  | {
      type:
        | "not_found"
        | "rate_limited"
        | "server_error"
        | "validation_error";
      message: string;
    };

export const initialLookupState: LookupState = {
  status: "idle",
  message: "",
  result: null,
};

export function lookupReducer(
  _state: LookupState,
  action: LookupAction,
): LookupState {
  if (action.type === "submit") {
    return { status: "loading", message: "", result: null };
  }

  if (action.type === "success") {
    return {
      status: "found",
      message: "",
      result: action.result,
    };
  }

  return {
    status: action.type,
    message: action.message,
    result: null,
  };
}
