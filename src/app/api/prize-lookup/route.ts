import { NextResponse, type NextRequest } from "next/server";
import {
  isValidWhatsapp,
  normalizeWhatsapp,
} from "@/lib/champion-guess";
import { toPublicPrizeResult } from "@/lib/prize-redemption-api";
import { consumePrizeLookupLimit } from "@/lib/prize-lookup-rate-limit";
import { createServiceClient } from "@/lib/supabase/service";
import type { PrizeKey } from "@/lib/prize-redemptions";

export const dynamic = "force-dynamic";

function jsonNoStore(body: unknown, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: {
      "Cache-Control": "no-store, private",
    },
  });
}

type LookupRow = {
  prize_key: PrizeKey;
  redeemed_at: string | null;
  expires_at: string;
  players:
    | { name: string; normalized_whatsapp: string }
    | Array<{ name: string; normalized_whatsapp: string }>
    | null;
};

export async function POST(request: NextRequest) {
  try {
    if (!(await consumePrizeLookupLimit(request))) {
      return jsonNoStore(
        {
          ok: false,
          error: "Too many checks. Please wait five minutes and try again.",
        },
        429,
      );
    }

    const body = await request.json();
    const phone = String(body.phone ?? "").trim();

    if (!isValidWhatsapp(phone)) {
      return jsonNoStore(
        { ok: false, error: "Please enter a valid phone number." },
        400,
      );
    }

    const normalizedPhone = normalizeWhatsapp(phone);
    const supabase = createServiceClient();
    const { data, error } = await supabase
      .from("prize_redemptions")
      .select(
        "prize_key, redeemed_at, expires_at, players!inner(name, normalized_whatsapp, is_disqualified)",
      )
      .eq("players.normalized_whatsapp", normalizedPhone)
      .eq("players.is_disqualified", false)
      .maybeSingle();

    if (error) throw error;

    const row = data as unknown as LookupRow | null;
    const player = Array.isArray(row?.players) ? row.players[0] : row?.players;

    if (!row || !player) {
      return jsonNoStore(
        {
          ok: false,
          error:
            "No eligible prize record was found. Please check the number entered.",
        },
        404,
      );
    }

    return jsonNoStore({
      ok: true,
      prize: toPublicPrizeResult({
        name: player.name,
        prizeKey: row.prize_key,
        redeemedAt: row.redeemed_at,
        expiresAt: row.expires_at,
      }),
    });
  } catch (error) {
    console.error(
      "prize_lookup_failed",
      error instanceof Error ? error.message : "unknown_error",
    );
    return jsonNoStore(
      {
        ok: false,
        error: "Unable to check your prize right now. Please try again.",
      },
      500,
    );
  }
}
