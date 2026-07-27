import "server-only";

import type { NextRequest } from "next/server";
import { createServiceClient } from "@/lib/supabase/service";
import { buildRateLimitFingerprint } from "@/lib/prize-lookup-fingerprint";

export async function consumePrizeLookupLimit(request: NextRequest) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown";
  const userAgent = request.headers.get("user-agent") || "unknown";
  const keyHash = buildRateLimitFingerprint(ip, userAgent);
  const supabase = createServiceClient();
  const { data, error } = await supabase.rpc(
    "consume_prize_lookup_rate_limit",
    {
      p_key_hash: keyHash,
      p_limit: 10,
      p_window_seconds: 300,
    },
  );

  if (error) throw error;
  return data === true;
}
