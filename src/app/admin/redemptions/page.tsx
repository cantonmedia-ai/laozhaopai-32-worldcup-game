import { AdminLayout } from "@/components/admin-layout";
import { AdminRedemptions } from "@/components/admin-redemptions";
import { requireAdminPasswordAccess } from "@/lib/admin-password";
import type { AdminRedemptionRow } from "@/lib/admin-redemptions";
import { createServiceClient } from "@/lib/supabase/service";
import type { PrizeKey } from "@/lib/prize-redemptions";

export const dynamic = "force-dynamic";

type DatabaseRow = {
  id: string;
  prize_key: PrizeKey;
  expires_at: string;
  redeemed_at: string | null;
  redeemed_by: string | null;
  players:
    | {
        name: string;
        whatsapp: string;
        normalized_whatsapp: string;
      }
    | Array<{
        name: string;
        whatsapp: string;
        normalized_whatsapp: string;
      }>
    | null;
};

export default async function AdminRedemptionsPage() {
  await requireAdminPasswordAccess("/admin/redemptions");

  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from("prize_redemptions")
    .select(
      "id, prize_key, expires_at, redeemed_at, redeemed_by, players!inner(name, whatsapp, normalized_whatsapp)",
    )
    .order("redeemed_at", { ascending: true, nullsFirst: true });

  const rows = ((data ?? []) as unknown as DatabaseRow[])
    .map((row): AdminRedemptionRow | null => {
      const player = Array.isArray(row.players) ? row.players[0] : row.players;
      if (!player) return null;
      return {
        id: row.id,
        name: player.name,
        phone: player.whatsapp,
        normalizedPhone: player.normalized_whatsapp,
        prizeKey: row.prize_key,
        expiresAt: row.expires_at,
        redeemedAt: row.redeemed_at,
        redeemedBy: row.redeemed_by,
      };
    })
    .filter((row): row is AdminRedemptionRow => row !== null);

  return (
    <AdminLayout active="/admin/redemptions">
      <div className="mb-6">
        <p className="text-sm font-black uppercase tracking-[0.25em] text-[#128c4a]">
          Prize Management
        </p>
        <h1 className="mt-2 text-4xl font-black">Redemptions</h1>
        <p className="mt-2 text-slate-600">
          Search a player by phone number and redeem each prize once.
        </p>
      </div>
      <AdminRedemptions
        rows={rows}
        loadError={
          error
            ? "Unable to load redemption records. Confirm the database migration is applied."
            : undefined
        }
      />
    </AdminLayout>
  );
}
