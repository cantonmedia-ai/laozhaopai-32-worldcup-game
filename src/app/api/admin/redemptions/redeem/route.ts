import { NextResponse, type NextRequest } from "next/server";
import { requireAdminApi } from "@/lib/admin-api";
import {
  isValidRedemptionId,
  mapRedeemResult,
  type RedeemDatabaseResult,
} from "@/lib/prize-redemption-api";
import { createServiceClient } from "@/lib/supabase/service";

function requestIsSameOrigin(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  const host =
    request.headers.get("x-forwarded-host") || request.headers.get("host");
  return Boolean(host && new URL(origin).host === host);
}

export async function POST(request: NextRequest) {
  const admin = await requireAdminApi(request);
  if (!admin.ok) return admin.response;

  if (!requestIsSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

  try {
    const body = await request.json();
    const redemptionId = String(body.redemptionId ?? "").trim();

    if (!isValidRedemptionId(redemptionId)) {
      return NextResponse.json(
        { error: "A valid redemption ID is required." },
        { status: 400 },
      );
    }

    const supabase = createServiceClient();
    const { data, error } = await supabase.rpc("redeem_prize", {
      p_redemption_id: redemptionId,
      p_redeemed_by:
        admin.user.email || admin.user.id || "shared-admin",
    });

    if (error) throw error;

    const row = (Array.isArray(data) ? data[0] : data) as
      | RedeemDatabaseResult
      | null;
    const result = mapRedeemResult(
      row ?? { outcome: "not_found", redeemed_at: null },
    );

    return NextResponse.json(
      {
        ok: result.ok,
        message: result.message,
        redeemedAt: result.redeemedAt,
      },
      { status: result.status },
    );
  } catch (error) {
    console.error(
      "admin_prize_redeem_failed",
      error instanceof Error ? error.message : "unknown_error",
    );
    return NextResponse.json(
      { error: "Unable to redeem this prize right now." },
      { status: 500 },
    );
  }
}
