import { NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/service";
import { MAX_PLAYER_ENTRIES } from "@/lib/champion-guess";

export async function GET() {
  const supabase = createServiceClient();
  const { count: totalEntries } = await supabase
    .from("players")
    .select("id", { count: "exact", head: true });
  const { count: eligiblePlayers } = await supabase
    .from("players")
    .select("id", { count: "exact", head: true })
    .eq("is_disqualified", false);
  const { data: countryRows, error: countryError } = await supabase
    .from("players")
    .select("selected_country, selected_country_code")
    .eq("is_disqualified", false);
  const { data: recentRows, error: recentError } = await supabase
    .from("players")
    .select("id, name, selected_country, selected_country_code, created_at")
    .eq("is_disqualified", false)
    .order("created_at", { ascending: false })
    .limit(10);

  if (countryError || recentError) {
    return NextResponse.json({ error: "Unable to load stats." }, { status: 500 });
  }

  const countryStats = Object.values(
    (countryRows ?? []).reduce<Record<string, { country: string; code: string | null; count: number }>>(
      (stats, row) => {
        const key = row.selected_country;
        stats[key] = stats[key] ?? {
          country: row.selected_country,
          code: row.selected_country_code,
          count: 0,
        };
        stats[key].count += 1;
        return stats;
      },
      {},
    ),
  ).sort((a, b) => b.count - a.count);

  return NextResponse.json({
    totalEntries: totalEntries ?? 0,
    totalPlayers: totalEntries ?? 0,
    eligiblePlayers: eligiblePlayers ?? 0,
    maxPlayers: MAX_PLAYER_ENTRIES,
    entryFull: (totalEntries ?? 0) >= MAX_PLAYER_ENTRIES,
    countryStats,
    recentPlayers: recentRows ?? [],
  });
}
