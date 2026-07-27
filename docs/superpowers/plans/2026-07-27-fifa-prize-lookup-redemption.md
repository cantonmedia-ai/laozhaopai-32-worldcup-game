# FIFA 2026 Prize Lookup and Staff Redemption Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a public phone-number prize lookup page and a protected staff redemption page covering all 341 real FIFA 2026 participants with one-time redemption and a 30 September 2026 deadline.

**Architecture:** Keep campaign ranking in the existing `players` and `winners` tables and add a dedicated `prize_redemptions` table for claim state. A shared typed prize catalog drives both player and admin presentation, while server-only endpoints perform exact public lookups, database-backed rate limiting, and atomic admin redemption.

**Tech Stack:** Next.js 16.2 App Router, React 19, TypeScript, Tailwind CSS 4, Supabase/PostgreSQL, Vitest, existing password-based admin session.

## Global Constraints

- Follow the relevant guides in `node_modules/next/dist/docs/` before writing Next.js code because this repository uses Next.js 16.2.9.
- Follow the existing FIFA campaign visual system: navy `#071525`, red `#d71920`, gold `#f4c542`, green `#128c4a`, white rounded cards, bold typography, and existing responsive navigation.
- Include exactly 341 real, non-disqualified participants: 153 first-to-sixth-prize winners and 188 participant rewards.
- Exclude all 159 virtual or disqualified players.
- Do not add QR codes, OTP verification, player-side redemption controls, staff accounts, or transferable voucher links.
- Expire all unredeemed prizes at 30 September 2026, 11:59 PM Asia/Kuala_Lumpur (`2026-09-30T15:59:59Z`).
- Preserve original `players` and `winners` data; redemption state belongs only in `prize_redemptions`.
- Public lookup must use an exact normalized phone match and return no email address, full participant list, or unrelated participant data.
- Redemption must be atomic so only one concurrent request can succeed.
- Preserve unrelated files and pre-existing workspace changes.

---

## File Structure

- `src/lib/prize-redemptions.ts`: Prize keys, bilingual catalog, rank mapping, status calculation, name masking, and response types.
- `src/lib/prize-lookup-rate-limit.ts`: Server-only request fingerprint hashing and database-backed rate-limit consumption.
- `supabase/migrations/043_prize_redemptions.sql`: Redemption table, indexes, idempotent seed function, and atomic redeem function.
- `supabase/migrations/044_prize_lookup_rate_limit.sql`: Database-backed public lookup rate-limit storage and atomic window counter.
- `src/app/api/prize-lookup/route.ts`: Exact public phone lookup endpoint.
- `src/components/prize-lookup-form.tsx`: Client form and voucher result presentation.
- `src/app/check-prize/page.tsx`: Public page shell.
- `src/app/api/admin/redemptions/route.ts`: Protected list/search/filter endpoint if client pagination is required.
- `src/app/api/admin/redemptions/redeem/route.ts`: Protected atomic redemption endpoint.
- `src/components/admin-redemptions.tsx`: Responsive staff search, filters, confirmation, and redemption controls.
- `src/app/admin/redemptions/page.tsx`: Protected admin redemption page and summary data loader.
- `src/components/champion-shell.tsx`: Public navigation entry and deliberate five-item mobile navigation.
- `src/components/admin-layout.tsx`: Admin sidebar entry.
- `public/assets/vouchers/*.png`: Seven supplied voucher images with stable filenames.
- `src/lib/prize-redemptions.test.ts`: Catalog, rank boundaries, status, masking, and normalization tests.
- `src/lib/prize-redemption-api.test.ts`: Public response and atomic outcome mapping tests.
- `vitest.config.ts`: TypeScript path-aware unit test configuration.
- `package.json` and `package-lock.json`: Test dependencies and scripts.

---

### Task 1: Test Harness and Typed Prize Catalog

**Files:**
- Create: `vitest.config.ts`
- Create: `src/lib/prize-redemptions.test.ts`
- Create: `src/lib/prize-redemptions.ts`
- Modify: `package.json`
- Modify: `package-lock.json`
- Create: `public/assets/vouchers/grand-prize-poon-choi.png`
- Create: `public/assets/vouchers/second-prize-jera-studio.png`
- Create: `public/assets/vouchers/third-prize-tcway-chicken.png`
- Create: `public/assets/vouchers/fourth-prize-birds-nest.png`
- Create: `public/assets/vouchers/fifth-prize-rm50.png`
- Create: `public/assets/vouchers/sixth-prize-assam-sauce.png`
- Create: `public/assets/vouchers/participant-reward-rm20.png`

**Interfaces:**
- Produces: `PrizeKey`, `PrizeDefinition`, `PRIZE_CATALOG`, `prizeKeyForRank(rank)`, `redemptionStatus(row, now?)`, `maskParticipantName(name)`, and `PRIZE_EXPIRY_ISO`.
- Consumes: Existing `normalizeWhatsapp()` and `isValidWhatsapp()` from `src/lib/champion-guess.ts`.

- [ ] **Step 1: Read the required Next.js testing and server/client component guides**

Read:

```powershell
Get-Content -Raw node_modules/next/dist/docs/01-app/02-guides/testing/vitest.md
Get-Content -Raw node_modules/next/dist/docs/01-app/01-getting-started/05-server-and-client-components.md
```

Expected: confirm Vitest configuration for the App Router and keep catalog logic independent of async Server Components.

- [ ] **Step 2: Install the unit-test dependencies and add scripts**

Run:

```powershell
npm install --save-dev vitest @vitejs/plugin-react jsdom
```

Add these scripts to `package.json`:

```json
{
  "test": "vitest run",
  "test:watch": "vitest"
}
```

- [ ] **Step 3: Configure Vitest**

Create `vitest.config.ts`:

```ts
import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  test: {
    environment: "jsdom",
    include: ["src/**/*.test.ts", "src/**/*.test.tsx"],
  },
});
```

- [ ] **Step 4: Copy the seven approved voucher images**

Copy each supplied image from `C:\Users\deric\Downloads` to the stable filename listed in this task. Preserve the original image bytes; do not recompress or edit them.

- [ ] **Step 5: Write the failing prize catalog tests**

Create `src/lib/prize-redemptions.test.ts` with boundary and status cases:

```ts
import { describe, expect, it } from "vitest";
import {
  PRIZE_CATALOG,
  PRIZE_EXPIRY_ISO,
  maskParticipantName,
  prizeKeyForRank,
  redemptionStatus,
} from "@/lib/prize-redemptions";

describe("prizeKeyForRank", () => {
  it.each([
    [1, "grand_prize"],
    [2, "grand_prize"],
    [3, "second_prize"],
    [5, "second_prize"],
    [6, "third_prize"],
    [55, "third_prize"],
    [56, "fourth_prize"],
    [105, "fourth_prize"],
    [106, "fifth_prize"],
    [135, "fifth_prize"],
    [136, "sixth_prize"],
    [153, "sixth_prize"],
    [154, "participant_reward"],
  ] as const)("maps rank %i to %s", (rank, key) => {
    expect(prizeKeyForRank(rank)).toBe(key);
  });
});

describe("redemptionStatus", () => {
  it("prioritizes redeemed over expired", () => {
    expect(
      redemptionStatus(
        { redeemedAt: "2026-08-01T00:00:00Z", expiresAt: PRIZE_EXPIRY_ISO },
        new Date("2026-10-01T00:00:00Z"),
      ),
    ).toBe("redeemed");
  });

  it("marks an unredeemed record expired after the deadline", () => {
    expect(
      redemptionStatus(
        { redeemedAt: null, expiresAt: PRIZE_EXPIRY_ISO },
        new Date("2026-09-30T16:00:00Z"),
      ),
    ).toBe("expired");
  });
});

it("defines all seven voucher images", () => {
  expect(Object.values(PRIZE_CATALOG)).toHaveLength(7);
  expect(Object.values(PRIZE_CATALOG).every((prize) => prize.image.startsWith("/assets/vouchers/"))).toBe(true);
});

it("masks participant names", () => {
  expect(maskParticipantName("Deric Tan")).toBe("D*******n");
});
```

- [ ] **Step 6: Run the tests to verify they fail**

Run:

```powershell
npm test -- src/lib/prize-redemptions.test.ts
```

Expected: FAIL because `src/lib/prize-redemptions.ts` does not exist.

- [ ] **Step 7: Implement the typed prize catalog**

Create `src/lib/prize-redemptions.ts` with:

```ts
export const PRIZE_EXPIRY_ISO = "2026-09-30T15:59:59Z";

export type PrizeKey =
  | "grand_prize"
  | "second_prize"
  | "third_prize"
  | "fourth_prize"
  | "fifth_prize"
  | "sixth_prize"
  | "participant_reward";

export type RedemptionStatus = "available" | "redeemed" | "expired";

export type BilingualLine = { zh: string; en: string };

export type PrizeDefinition = {
  key: PrizeKey;
  tierZh: string;
  tierEn: string;
  nameZh: string;
  nameEn: string;
  value: number;
  image: string;
  conditions: BilingualLine[];
};

export function prizeKeyForRank(rank: number | null): PrizeKey {
  if (rank !== null && rank >= 1 && rank <= 2) return "grand_prize";
  if (rank !== null && rank >= 3 && rank <= 5) return "second_prize";
  if (rank !== null && rank >= 6 && rank <= 55) return "third_prize";
  if (rank !== null && rank >= 56 && rank <= 105) return "fourth_prize";
  if (rank !== null && rank >= 106 && rank <= 135) return "fifth_prize";
  if (rank !== null && rank >= 136 && rank <= 153) return "sixth_prize";
  return "participant_reward";
}

export function redemptionStatus(
  row: { redeemedAt: string | null; expiresAt: string },
  now = new Date(),
): RedemptionStatus {
  if (row.redeemedAt) return "redeemed";
  return now.getTime() > new Date(row.expiresAt).getTime() ? "expired" : "available";
}

export function maskParticipantName(name: string) {
  const value = name.trim();
  if (value.length <= 2) return value;
  return `${value[0]}${"*".repeat(value.length - 2)}${value.at(-1)}`;
}
```

Populate `PRIZE_CATALOG` with these exact definitions:

- `grand_prize`: 特等奖 / Grand Prize; 老招牌广西鲍鱼盆菜（6人份） / Canton Kitchen Guangxi Abalone Poon Choi for 6 Persons; RM368; `/assets/vouchers/grand-prize-poon-choi.png`; book at least three days in advance, book online or contact the outlet, dine-in at the designated outlet only, and present valid winning proof.
- `second_prize`: 二等奖 / Second Prize; Jera Studio 赞助明星肖像体验 / Celebrity Portrait Experience Sponsored by Jera Studio; RM298; `/assets/vouchers/second-prize-jera-studio.png`; Jera Studio contacts the winner, arrangements are subject to Jera Studio confirmation, and valid winning proof is required.
- `third_prize`: 三等奖 / Third Prize; TCWAY 赞助招牌马草鸡一只 / One Whole Signature Ma Cho Chicken Sponsored by TCWAY; RM135; `/assets/vouchers/third-prize-tcway-chicken.png`; book one day in advance, book online or contact the outlet, dine-in only, one whole chicken per voucher, and valid winning proof is required.
- `fourth_prize`: 四等奖 / Fourth Prize; 燕遇美赞助现炖燕窝一罐 / One Jar of Freshly Steamed Bird’s Nest Sponsored by Yan Yu Mei; RM38; `/assets/vouchers/fourth-prize-birds-nest.png`; book one day in advance, book online or contact the outlet, one jar per voucher, designated outlet only, and valid winning proof is required.
- `fifth_prize`: 五等奖 / Fifth Prize; 老招牌RM50现金礼券 / Canton Kitchen RM50 Cash Voucher; RM50; `/assets/vouchers/fifth-prize-rm50.png`; dine-in only, RM100 minimum spend, walk-in redemption, single use, no cash exchange or change, and valid winning proof is required.
- `sixth_prize`: 六等奖 / Sixth Prize; 老招牌招牌亚三酱一罐 / One Jar of Canton Kitchen Signature Assam Sauce; RM18; `/assets/vouchers/sixth-prize-assam-sauce.png`; walk-in collection, one jar per voucher, valid winning proof required, and collection before the deadline.
- `participant_reward`: 参与奖 / Participant Reward; RM20堂食礼券，最低消费RM60 / RM20 Dine-in Voucher with RM60 Minimum Spend; RM20; `/assets/vouchers/participant-reward-rm20.png`; dine-in only, RM60 minimum spend, walk-in redemption, single use, no cash exchange or change, and valid participant proof is required.

Use these exact Chinese/English `BilingualLine` pairs:

- Grand Prize:
  - 须至少提前3天预约。 / Booking must be made at least 3 days in advance.
  - 可通过线上预约系统预订，或直接联系门店。 / Book online or contact the outlet directly.
  - 仅限在指定门店堂食享用。 / Valid for dine-in at the designated outlet only.
  - 兑换时须出示有效得奖凭证。 / A valid winning voucher must be presented for redemption.
- Second Prize:
  - Jera Studio 将直接联系得奖者。 / Jera Studio will contact the winner directly.
  - 预约日期、时间及体验安排以 Jera Studio 的确认为准。 / The appointment date, time and experience arrangements are subject to Jera Studio’s confirmation.
  - 兑换时须出示有效得奖凭证。 / A valid winning voucher must be presented for redemption.
- Third Prize:
  - 须至少提前1天预约。 / Booking must be made at least 1 day in advance.
  - 可通过线上预约系统预订，或直接联系门店。 / Book online or contact the outlet directly.
  - 仅限堂食，不适用于外带或外送。 / Valid for dine-in only. Not applicable for takeaway or delivery.
  - 每张得奖券可兑换招牌马草鸡一只。 / Each winning voucher is valid for one whole Signature Ma Cho Chicken.
  - 兑换时须出示有效得奖凭证。 / A valid winning voucher must be presented for redemption.
- Fourth Prize:
  - 须至少提前1天预约。 / Booking must be made at least 1 day in advance.
  - 可通过线上预约系统预订，或直接联系门店。 / Book online or contact the outlet directly.
  - 每张得奖券可兑换现炖燕窝一罐。 / Each winning voucher is valid for one jar of freshly steamed bird’s nest.
  - 仅限在指定门店享用。 / Valid at the designated outlet only.
  - 兑换时须出示有效得奖凭证。 / A valid winning voucher must be presented for redemption.
- Fifth Prize:
  - 仅限堂食使用。 / Valid for dine-in only.
  - 最低消费为RM100。 / A minimum spend of RM100 is required.
  - 无须预约，可直接到门店使用。 / No advance booking is required. Walk-in redemption is allowed.
  - 每张礼券仅限使用一次。 / Each voucher can only be used once.
  - 不可兑换现金或找零。 / Not exchangeable for cash and no change will be given.
  - 兑换时须出示有效得奖凭证。 / A valid winning voucher must be presented for redemption.
- Sixth Prize:
  - 无须预约，可直接到指定门店领取。 / No advance booking is required. Walk-in redemption is allowed.
  - 每张得奖券可兑换招牌亚三酱一罐。 / Each winning voucher is valid for one jar of Signature Assam Sauce.
  - 兑换时须出示有效得奖凭证。 / A valid winning voucher must be presented for redemption.
  - 须在指定兑换期限内领取，逾期作废。 / The prize must be collected within the stated redemption period.
- Participant Reward:
  - 仅限堂食使用。 / Valid for dine-in only.
  - 最低消费为RM60。 / A minimum spend of RM60 is required.
  - 无须预约，可直接到门店使用。 / No advance booking is required. Walk-in redemption is allowed.
  - 每张礼券仅限使用一次。 / Each voucher can only be used once.
  - 不可兑换现金或找零。 / Not exchangeable for cash and no change will be given.
  - 兑换时须出示有效参与凭证。 / A valid participant voucher must be presented for redemption.

Export `GENERAL_REDEMPTION_TERMS` with these exact bilingual pairs:

- 所有奖品及礼券不可兑换现金、转售或转让。 / All prizes and vouchers are not exchangeable for cash, resale or transfer.
- 每份奖品或礼券仅限兑换一次。 / Each prize or voucher can only be redeemed once.
- 得奖者须在指定有效期内完成预约或兑换，逾期作废。 / Winners must make their booking or redemption within the stated validity period.
- 所有预约须视门店座位、食材及供应情况而定。 / All bookings are subject to outlet availability, ingredients and stock.
- 礼券不可与其他优惠、折扣或促销同时使用。 / Vouchers cannot be used together with other promotions or discounts.
- 如有任何争议，老招牌及相关赞助商保留最终决定权。 / In the event of any dispute, Canton Kitchen and the respective sponsors reserve the right of final decision.

- [ ] **Step 8: Run the catalog tests**

Run:

```powershell
npm test -- src/lib/prize-redemptions.test.ts
```

Expected: PASS for all rank boundaries, status precedence, image mappings, and name masking.

- [ ] **Step 9: Commit the catalog and assets**

```powershell
git add package.json package-lock.json vitest.config.ts src/lib/prize-redemptions.ts src/lib/prize-redemptions.test.ts public/assets/vouchers
git commit -m "feat: add FIFA prize redemption catalog"
```

---

### Task 2: Redemption Schema, Idempotent Seed, and Atomic Redeem

**Files:**
- Create: `supabase/migrations/043_prize_redemptions.sql`
- Create: `src/lib/prize-redemption-api.test.ts`
- Create: `src/lib/prize-redemption-api.ts`

**Interfaces:**
- Consumes: `PrizeKey` and `PRIZE_EXPIRY_ISO` from Task 1.
- Produces: PostgreSQL functions `seed_prize_redemptions()` and `redeem_prize(uuid, text)`, plus TypeScript `mapRedeemResult()`.

- [ ] **Step 1: Write failing result-mapping tests**

Create `src/lib/prize-redemption-api.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { mapRedeemResult } from "@/lib/prize-redemption-api";

describe("mapRedeemResult", () => {
  it("maps a successful database result", () => {
    expect(mapRedeemResult({ outcome: "redeemed", redeemed_at: "2026-08-01T01:00:00Z" })).toEqual({
      ok: true,
      status: 200,
      redeemedAt: "2026-08-01T01:00:00Z",
    });
  });

  it.each([
    ["already_redeemed", 409],
    ["expired", 409],
    ["not_found", 404],
  ] as const)("maps %s to HTTP %i", (outcome, status) => {
    expect(mapRedeemResult({ outcome, redeemed_at: null }).status).toBe(status);
  });
});
```

- [ ] **Step 2: Run the mapping tests to verify they fail**

Run:

```powershell
npm test -- src/lib/prize-redemption-api.test.ts
```

Expected: FAIL because `mapRedeemResult` is undefined.

- [ ] **Step 3: Implement the result mapper**

Create `src/lib/prize-redemption-api.ts` with a discriminated mapper returning exact `redeemed`, `already_redeemed`, `expired`, and `not_found` outcomes and user-safe messages.

- [ ] **Step 4: Run the mapping tests**

Run:

```powershell
npm test -- src/lib/prize-redemption-api.test.ts
```

Expected: PASS.

- [ ] **Step 5: Write the migration**

Create `supabase/migrations/043_prize_redemptions.sql` containing:

```sql
create table if not exists public.prize_redemptions (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null unique references public.players(id) on delete cascade,
  prize_key text not null check (prize_key in (
    'grand_prize', 'second_prize', 'third_prize', 'fourth_prize',
    'fifth_prize', 'sixth_prize', 'participant_reward'
  )),
  expires_at timestamptz not null default '2026-09-30T15:59:59Z',
  redeemed_at timestamptz,
  redeemed_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists prize_redemptions_prize_key_idx
  on public.prize_redemptions(prize_key);
create index if not exists prize_redemptions_redeemed_at_idx
  on public.prize_redemptions(redeemed_at);

alter table public.prize_redemptions enable row level security;
```

Add an `updated_at` trigger using the existing `public.set_updated_at()` function.

Add `seed_prize_redemptions()` as a service-role-only, security-definer function. It must:

- Select `players.is_disqualified = false`.
- Left join only `winners.is_winner = true`.
- Map ranks 1–153 to the six prize keys.
- Map all eligible players without a winning rank to `participant_reward`.
- Upsert by `player_id`.
- Never clear `redeemed_at` or `redeemed_by`.
- Set the fixed expiry timestamp.

Add `redeem_prize(p_redemption_id uuid, p_redeemed_by text)` as a service-role-only, security-definer function. Perform one conditional update:

```sql
update public.prize_redemptions
set redeemed_at = now(),
    redeemed_by = nullif(trim(p_redeemed_by), ''),
    updated_at = now()
where id = p_redemption_id
  and redeemed_at is null
  and expires_at >= now()
returning redeemed_at into v_redeemed_at;
```

If no row is updated, return exactly one outcome: `already_redeemed`, `expired`, or `not_found`.

- [ ] **Step 6: Apply the migration to the configured Supabase project**

Use the repository's established migration workflow. Before applying, inspect the target project and confirm that migration `043` has not already been applied.

Expected: tables and functions are created without modifying existing winner or player records.

- [ ] **Step 7: Seed and verify assignment counts**

Run:

```sql
select public.seed_prize_redemptions();

select
  count(*) as total,
  count(*) filter (where prize_key <> 'participant_reward') as winners,
  count(*) filter (where prize_key = 'participant_reward') as participants
from public.prize_redemptions;
```

Expected: `total = 341`, `winners = 153`, `participants = 188`.

Verify exclusions:

```sql
select count(*)
from public.prize_redemptions r
join public.players p on p.id = r.player_id
where p.is_disqualified = true;
```

Expected: `0`.

- [ ] **Step 8: Commit the schema and mapping**

```powershell
git add supabase/migrations/043_prize_redemptions.sql src/lib/prize-redemption-api.ts src/lib/prize-redemption-api.test.ts
git commit -m "feat: add atomic prize redemption storage"
```

---

### Task 3: Database-Backed Public Lookup Rate Limit and API

**Files:**
- Create: `supabase/migrations/044_prize_lookup_rate_limit.sql`
- Create: `src/lib/prize-lookup-rate-limit.ts`
- Create: `src/app/api/prize-lookup/route.ts`
- Modify: `src/lib/prize-redemption-api.test.ts`

**Interfaces:**
- Consumes: `normalizeWhatsapp()`, `isValidWhatsapp()`, `PRIZE_CATALOG`, `redemptionStatus()`, and Supabase service client.
- Produces: `POST /api/prize-lookup` returning `{ ok: true, prize: PublicPrizeResult }` or a neutral error; `consume_prize_lookup_rate_limit(text, int, int)`.

- [ ] **Step 1: Read the relevant Next.js route-handler and data-security guides**

Read:

```powershell
Get-Content -Raw node_modules/next/dist/docs/01-app/01-getting-started/15-route-handlers.md
Get-Content -Raw node_modules/next/dist/docs/01-app/02-guides/data-security.md
```

- [ ] **Step 2: Add failing public-response tests**

Extend `src/lib/prize-redemption-api.test.ts` to verify:

```ts
it("returns only masked public fields", () => {
  const result = toPublicPrizeResult({
    name: "Deric Tan",
    email: "private@example.com",
    whatsapp: "60123456789",
    prizeKey: "fifth_prize",
    redeemedAt: null,
    expiresAt: PRIZE_EXPIRY_ISO,
  });
  expect(result.name).toBe("D*******n");
  expect(result).not.toHaveProperty("email");
  expect(result).not.toHaveProperty("whatsapp");
});
```

- [ ] **Step 3: Run the public-response test to verify it fails**

Run:

```powershell
npm test -- src/lib/prize-redemption-api.test.ts
```

Expected: FAIL because `toPublicPrizeResult` is undefined.

- [ ] **Step 4: Create the database-backed rate-limit migration**

Create `supabase/migrations/044_prize_lookup_rate_limit.sql` with a private, RLS-protected table:

```sql
create table if not exists public.prize_lookup_rate_limits (
  key_hash text not null,
  window_started_at timestamptz not null,
  request_count integer not null default 1,
  primary key (key_hash, window_started_at)
);

alter table public.prize_lookup_rate_limits enable row level security;
```

Add a service-role-only `consume_prize_lookup_rate_limit(p_key_hash text, p_limit int, p_window_seconds int)` function. It must compute the fixed database-time window, atomically increment the row, and return `true` only while `request_count <= p_limit`.

Use a limit of 10 requests per five-minute window.

- [ ] **Step 5: Apply migration 044**

Use the repository's established migration workflow and verify one direct RPC call returns `true`.

- [ ] **Step 6: Implement the server-only fingerprint helper**

Create `src/lib/prize-lookup-rate-limit.ts`:

```ts
import "server-only";
import { createHash } from "node:crypto";
import type { NextRequest } from "next/server";
import { createServiceClient } from "@/lib/supabase/service";

export async function consumePrizeLookupLimit(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
    ?? request.headers.get("x-real-ip")
    ?? "unknown";
  const agent = request.headers.get("user-agent") ?? "unknown";
  const keyHash = createHash("sha256").update(`${ip}|${agent}`).digest("hex");
  const supabase = createServiceClient();
  const { data, error } = await supabase.rpc("consume_prize_lookup_rate_limit", {
    p_key_hash: keyHash,
    p_limit: 10,
    p_window_seconds: 300,
  });
  if (error) throw error;
  return data === true;
}
```

- [ ] **Step 7: Implement the public response mapper and route**

Implement `toPublicPrizeResult()` in `src/lib/prize-redemption-api.ts`. It must return only:

```ts
type PublicPrizeResult = {
  name: string;
  prizeKey: PrizeKey;
  prize: PrizeDefinition;
  status: RedemptionStatus;
  redeemedAt: string | null;
  expiresAt: string;
};
```

Create `src/app/api/prize-lookup/route.ts`:

- Accept JSON `{ phone: string }`.
- Reject invalid formats with HTTP 400.
- Consume the rate limit before querying player data; return HTTP 429 when exceeded.
- Normalize the phone using `normalizeWhatsapp()`.
- Query one `prize_redemptions` row joined to `players(name, normalized_whatsapp)`.
- Require exact `normalized_whatsapp` equality.
- Return the same HTTP 404 message for unknown, virtual, disqualified, or absent redemption rows.
- Add `Cache-Control: no-store, private`.
- Log only a generic failure code; never log the entered phone number.

- [ ] **Step 8: Run the API helper tests**

Run:

```powershell
npm test -- src/lib/prize-redemption-api.test.ts
```

Expected: PASS, including the field-allowlist assertion.

- [ ] **Step 9: Commit the public lookup API**

```powershell
git add supabase/migrations/044_prize_lookup_rate_limit.sql src/lib/prize-lookup-rate-limit.ts src/lib/prize-redemption-api.ts src/lib/prize-redemption-api.test.ts src/app/api/prize-lookup/route.ts
git commit -m "feat: add private prize lookup API"
```

---

### Task 4: Public Check-Prize Page

**Files:**
- Create: `src/components/prize-lookup-form.tsx`
- Create: `src/components/prize-lookup-form.test.ts`
- Create: `src/app/check-prize/page.tsx`
- Modify: `src/components/champion-shell.tsx`

**Interfaces:**
- Consumes: `POST /api/prize-lookup`, `PublicPrizeResult`, `GENERAL_REDEMPTION_TERMS`.
- Produces: Public `/check-prize` route and campaign navigation entry.

- [ ] **Step 1: Write the form state reducer tests**

Create `src/components/prize-lookup-form.test.ts` and test the exported pure `lookupReducer` transitions for `idle`, `loading`, `found`, `not_found`, `rate_limited`, and `server_error`.

- [ ] **Step 2: Run the form-state tests to verify they fail**

Run:

```powershell
npm test -- src/components/prize-lookup-form.test.ts
```

Expected: FAIL because the reducer is not implemented.

- [ ] **Step 3: Implement the client lookup form**

Create `src/components/prize-lookup-form.tsx` with:

- Controlled phone input using `inputMode="tel"` and `autoComplete="tel"`.
- Client validation using `isValidWhatsapp()`.
- A gold `Check My Prize / 查询我的奖品` submit button.
- Loading, validation, neutral not-found, rate-limit, and retry states.
- A result card that renders only the returned assigned voucher.
- Masked name, bilingual tier/name, value, expiry date, and status badge.
- Green `Available`, slate `Already Redeemed`, and red `Expired` visual states.
- Prize-specific conditions directly below the image.
- Expandable bilingual general terms using native `<details>`.
- No player-side redeem action.

- [ ] **Step 4: Implement the public page**

Create `src/app/check-prize/page.tsx` as a Server Component using:

```tsx
<ChampionShell active="/check-prize">
  <section className="relative overflow-hidden px-4 py-10 md:py-16">
    <div className="mx-auto max-w-3xl">
      <PrizeLookupForm />
    </div>
  </section>
</ChampionShell>
```

Add campaign copy explaining that staff handles redemption at the outlet.

- [ ] **Step 5: Update campaign navigation**

Modify `src/components/champion-shell.tsx`:

- Add `查询奖品 / Check Prize` at `/check-prize`.
- Replace `navItems.slice(0, 5)` with an explicit five-item mobile list that includes Check Prize.
- Keep the existing desktop and mobile visual styles.
- Because the campaign has ended, do not make `/join` the dominant header action; point the header gold action to `/check-prize` and label it `Check Prize`.

- [ ] **Step 6: Run tests, lint, and type-aware build**

Run:

```powershell
npm test
npm run lint
npm run build
```

Expected: all commands exit 0.

- [ ] **Step 7: Verify the public page visually**

Run the local app and inspect `/check-prize` at mobile and desktop sizes. Confirm:

- No horizontal scrolling.
- Correct voucher image aspect ratio.
- Bilingual text remains readable.
- Loading and error messages do not shift controls off-screen.
- No full phone or email is visible.

- [ ] **Step 8: Commit the public page**

```powershell
git add src/app/check-prize/page.tsx src/components/prize-lookup-form.tsx src/components/prize-lookup-form.test.ts src/components/champion-shell.tsx
git commit -m "feat: add player prize lookup page"
```

---

### Task 5: Protected Admin Redemption API

**Files:**
- Create: `src/app/api/admin/redemptions/redeem/route.ts`
- Modify: `src/lib/prize-redemption-api.test.ts`

**Interfaces:**
- Consumes: `requireAdminApi()`, Supabase `redeem_prize()` RPC, and `mapRedeemResult()`.
- Produces: `POST /api/admin/redemptions/redeem` accepting `{ redemptionId: string }`.

- [ ] **Step 1: Add failing tests for admin outcome handling**

Test:

- Missing ID returns 400.
- Unauthenticated request mapping returns 401.
- `redeemed` returns 200 with timestamp.
- `already_redeemed` returns 409.
- `expired` returns 409.
- `not_found` returns 404.

Keep the route thin by testing the pure request-body and result mappers in `src/lib/prize-redemption-api.test.ts`.

- [ ] **Step 2: Run tests to verify failure**

Run:

```powershell
npm test -- src/lib/prize-redemption-api.test.ts
```

Expected: FAIL for the new admin validation cases.

- [ ] **Step 3: Implement the protected redeem route**

Create `src/app/api/admin/redemptions/redeem/route.ts`:

```ts
export async function POST(request: NextRequest) {
  const admin = await requireAdminApi(request);
  if (!admin.ok) return admin.response;

  const { redemptionId } = await request.json();
  // Validate UUID, call redeem_prize, map exact outcome.
}
```

Pass `admin.user.email || admin.user.id || "shared-admin"` as `p_redeemed_by`. Never permit the client to choose `redeemed_by`, `redeemed_at`, or status.

- [ ] **Step 4: Run the tests**

Run:

```powershell
npm test -- src/lib/prize-redemption-api.test.ts
```

Expected: PASS.

- [ ] **Step 5: Commit the admin API**

```powershell
git add src/app/api/admin/redemptions/redeem/route.ts src/lib/prize-redemption-api.ts src/lib/prize-redemption-api.test.ts
git commit -m "feat: add protected prize redeem action"
```

---

### Task 6: Staff Redemption Page

**Files:**
- Create: `src/components/admin-redemptions.tsx`
- Create: `src/app/admin/redemptions/page.tsx`
- Modify: `src/components/admin-layout.tsx`

**Interfaces:**
- Consumes: `prize_redemptions` joined to `players`, `PRIZE_CATALOG`, `redemptionStatus()`, and `POST /api/admin/redemptions/redeem`.
- Produces: Protected `/admin/redemptions` page with search, filters, summaries, confirmation, and disabled redeemed actions.

- [ ] **Step 1: Add failing filter and summary tests**

Extract and test pure helpers:

```ts
summarizeRedemptions(rows, now)
filterRedemptions(rows, { phoneQuery, prizeKey, status }, now)
```

Test partial phone matching, each prize filter, each status filter, and counts for available/redeemed/expired.

- [ ] **Step 2: Run tests to verify they fail**

Run:

```powershell
npm test -- src/lib/prize-redemption-api.test.ts
```

Expected: FAIL because summary/filter helpers are undefined.

- [ ] **Step 3: Implement the admin data loader**

Create `src/app/admin/redemptions/page.tsx`:

- Use `AdminLayout active="/admin/redemptions"` so existing password access is enforced.
- Query `prize_redemptions(id, prize_key, expires_at, redeemed_at, redeemed_by, players(name, whatsapp, normalized_whatsapp))`.
- Order by unredeemed first, then participant name.
- Pass serializable rows into the client component.
- Render summary cards for total, available, redeemed, and expired.

- [ ] **Step 4: Implement the responsive admin component**

Create `src/components/admin-redemptions.tsx` with:

- Phone search accepting full or partial input.
- Prize dropdown with all seven prize keys.
- Status dropdown: All, Available, Already Redeemed, Expired.
- Desktop table using the existing admin rounded-white-card pattern.
- Mobile stacked cards below the desktop breakpoint.
- Columns/fields: Player, Phone, Prize, Value, Status, Redeemed Time, Action.
- Red `Redeem` button only for available records.
- Native confirmation dialog via `window.confirm()` containing player, phone, and prize.
- Loading state that disables the active row.
- Green disabled `Already Redeemed` action for redeemed rows.
- Gray disabled `Expired` action for expired rows.
- HTTP 409 handling that refreshes the row/page and displays the server message.
- `router.refresh()` after a successful redemption.

- [ ] **Step 5: Add the admin navigation entry**

Modify `src/components/admin-layout.tsx`:

```ts
{ href: "/admin/redemptions", label: "Redemptions", icon: BadgeCheck }
```

Use the same active, hover, and mobile behavior as existing entries.

- [ ] **Step 6: Run tests, lint, and build**

Run:

```powershell
npm test
npm run lint
npm run build
```

Expected: all commands exit 0.

- [ ] **Step 7: Verify staff workflows visually**

In an authenticated local admin session:

- Search a participant by the last four phone digits.
- Filter to participant rewards.
- Redeem one test record.
- Confirm it immediately changes to Already Redeemed.
- Confirm the button is disabled.
- Attempt the same API call again and verify HTTP 409.
- Confirm desktop table and mobile cards show the same data.

- [ ] **Step 8: Commit the admin page**

```powershell
git add src/app/admin/redemptions/page.tsx src/components/admin-redemptions.tsx src/components/admin-layout.tsx src/lib/prize-redemption-api.ts src/lib/prize-redemption-api.test.ts
git commit -m "feat: add staff prize redemption page"
```

---

### Task 7: Production Verification and Handoff

**Files:**
- Modify only if verification reveals a scoped defect in files from Tasks 1–6.

**Interfaces:**
- Consumes: Complete public and admin flows.
- Produces: Verified production-ready feature and evidence.

- [ ] **Step 1: Run the full automated verification**

Run:

```powershell
npm test
npm run lint
npm run build
```

Expected: all commands exit 0 with no ignored failures.

- [ ] **Step 2: Verify production data invariants**

Run database queries for:

```sql
select count(*) from public.prize_redemptions;
select prize_key, count(*) from public.prize_redemptions group by prize_key order by prize_key;
select count(*)
from public.prize_redemptions r
join public.players p on p.id = r.player_id
where p.is_disqualified = true;
```

Expected:

- Total 341
- Grand prize 2
- Second prize 3
- Third prize 50
- Fourth prize 50
- Fifth prize 30
- Sixth prize 18
- Participant reward 188
- Disqualified count 0

- [ ] **Step 3: Verify public privacy and lookup behavior**

Use one known eligible phone in common formats (`01…`, `601…`, `+601…`) and confirm they resolve to the same masked participant. Confirm:

- Response contains no `email`, full `whatsapp`, `normalized_whatsapp`, IP address, device ID, or unrelated record.
- Unknown and disqualified numbers receive the same neutral 404 shape.
- Eleven requests in one five-minute window trigger HTTP 429.
- Response has `Cache-Control: no-store, private`.

- [ ] **Step 4: Verify atomic redemption without consuming a real prize**

In a controlled database transaction or disposable test record:

- Send two concurrent redeem calls for the same available redemption.
- Confirm exactly one returns 200.
- Confirm the other returns 409.
- Confirm one `redeemed_at` timestamp exists.
- Roll back or remove the disposable record; do not reset a real participant's redemption.

- [ ] **Step 5: Verify the deadline logic**

Unit-test times immediately before and after `2026-09-30T15:59:59Z`. Confirm an already-redeemed record remains redeemed after the deadline.

- [ ] **Step 6: Perform browser QA**

Inspect these routes at mobile and desktop widths:

- `/check-prize`
- `/admin/redemptions`

Capture screenshots and confirm current design standards, bilingual readability, correct image assignment, no overflow, disabled redeemed actions, and clear expired styling.

- [ ] **Step 7: Inspect the final diff**

Run:

```powershell
git status --short
git diff --check
git log --oneline -8
```

Confirm only scoped feature files were committed and unrelated workspace changes remain untouched.

- [ ] **Step 8: Report completion**

Report:

- Public and admin routes
- Database assignment counts
- Test/lint/build results
- Voucher deadline
- Any intentionally excluded records or known operational limitations
