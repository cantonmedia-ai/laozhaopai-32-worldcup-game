# FIFA 2026 Prize Lookup and Staff Redemption Design

## Objective

Add a public, mobile-first page where a real FIFA 2026 participant can enter the phone number used for the campaign and see their assigned prize, voucher artwork, redemption conditions, and current redemption status.

Add a password-protected admin page where staff can find any real participant, redeem the assigned prize once, and see when it was redeemed.

## Scope

The feature covers all 341 real, non-disqualified participants:

- Ranks 1–153 receive their assigned first-to-sixth prize.
- The remaining 188 participants receive the RM20 dine-in voucher with RM60 minimum spend.
- The 159 virtual or disqualified players are excluded.

The feature does not use QR codes, player-side redemption buttons, OTP verification, staff accounts, or transferable voucher links.

## User Experience

### Player prize lookup

A new `查询奖品 / Check Prize` item is added to the campaign navigation.

The page follows the current FIFA campaign design system:

- Dark navy page and header
- Red primary action
- Gold highlights
- White rounded content cards
- Bold typography
- Existing desktop navigation and mobile bottom navigation patterns

The initial view contains one centered lookup card with:

- Bilingual title and supporting text
- Phone-number input
- `Check My Prize` button
- Clear validation and retry messages

The lookup requires an exact match after applying the campaign's phone-number normalization rules.

When a record is found, the result contains:

- Masked participant name
- Prize tier in Chinese and English
- Prize name and value
- Matching supplied voucher artwork
- Bilingual prize-specific redemption conditions
- Valid-until date
- Current status: `Available`, `Already Redeemed`, or `Expired`
- Expandable bilingual general terms

Players cannot redeem a prize from this page. The page does not display email addresses, full phone numbers, participant lists, internal rank-selection details, or admin controls.

### Staff redemption page

A new `Redemptions` item is added to the existing protected admin sidebar. It uses the existing admin authentication and visual patterns.

The page contains:

- Summary cards for total real participants, available prizes, and redeemed prizes
- Search by full or partial phone number
- Filters for prize tier and redemption status
- A responsive participant table on desktop
- Stacked participant cards on mobile

Each result displays:

- Participant name
- Phone number
- Prize tier and prize
- Value
- Redemption status
- Redemption date and time when applicable
- Action

An available record has a red `Redeem` button. Selecting it opens a confirmation dialog showing the participant, phone number, and prize. Confirming changes the status to redeemed and records the redemption timestamp. A redeemed record has a disabled action and a green `Already Redeemed` label.

## Voucher Content

The seven supplied images are used for:

1. Grand Prize: Canton Kitchen Guangxi Abalone Poon Choi for 6 Persons, RM368
2. Second Prize: Jera Studio Celebrity Portrait Experience, RM298
3. Third Prize: TCWAY Signature Ma Cho Chicken, RM135
4. Fourth Prize: Yan Yu Mei Freshly Steamed Bird's Nest, RM38
5. Fifth Prize: Canton Kitchen RM50 Cash Voucher
6. Sixth Prize: Canton Kitchen Signature Assam Sauce, RM18
7. Participant Reward: RM20 Dine-in Voucher with RM60 minimum spend

Prize-specific bilingual redemption conditions and the supplied general terms are displayed beneath the assigned image.

All prizes and vouchers expire on **30 September 2026 at 11:59 PM Asia/Kuala_Lumpur time**. After the deadline, an unredeemed record is displayed as expired and cannot be redeemed.

## Data Model

Create a dedicated redemption table with one row per eligible player. The row references the original player and contains:

- Unique row identifier
- Unique player reference
- Stable prize key
- Redemption status
- Expiry timestamp
- Redemption timestamp
- Admin audit label
- Creation and update timestamps

Prize names, values, images, and bilingual conditions are maintained in one application-level prize catalog keyed by the stable prize key. They are not copied into every database row.

The redemption table is seeded idempotently from the final campaign result:

- Existing rank-to-prize rules assign ranks 1–153.
- Every other non-disqualified player receives the participant-reward key.
- Disqualified players are never inserted.
- Re-running the seed does not create duplicates or reset redeemed records.

The original `players` and `winners` records remain the source of campaign identity and ranking. Redemption state is isolated so prize collection does not alter winner selection.

## Public Lookup API

The player page sends a `POST` request containing the entered phone number. The server:

1. Validates and normalizes the number.
2. Looks for one eligible redemption record by the player's normalized phone number.
3. Returns only the minimum display data needed by the result card.

The endpoint:

- Uses the server-side database client
- Is never cached
- Applies request rate limiting
- Does not expose list or fuzzy-search behavior
- Uses the same neutral not-found response for unknown, virtual, and disqualified entries
- Never returns email, full participant exports, or unrelated player records

## Admin Redemption API

Admin list and redemption actions require the existing admin password session.

The redeem action is a server-side atomic update that succeeds only when:

- The record exists
- It is not already redeemed
- Its expiry timestamp is still in the future

The update records the current timestamp and an admin audit label. Because the existing admin authentication is a shared password rather than individual staff accounts, the audit identifies the admin session rather than a named staff member.

If two staff members try to redeem the same record simultaneously, only the first update succeeds. The second receives an `Already redeemed` conflict response and refreshes the displayed record.

## Status Rules

- `Available`: not redeemed and current time is on or before the expiry deadline
- `Already Redeemed`: redemption timestamp exists
- `Expired`: not redeemed and current time is after the expiry deadline

`Already Redeemed` takes precedence over `Expired`, so a legitimately redeemed record continues to show its redemption history after the campaign deadline.

## Error Handling

- Invalid phone format: show a field-level validation message.
- No eligible record: show a neutral not-found message.
- Already redeemed: show the redemption status and timestamp without a player action.
- Expired: show the expiry status and disable admin redemption.
- Temporary server failure: keep the entered phone number and provide a retry action.
- Missing artwork: render the prize details and conditions with a neutral image placeholder.
- Duplicate or concurrent admin redemption: preserve the original redemption and show a conflict message.

## Verification

Automated and manual checks must confirm:

- Exactly 341 eligible redemption records
- Exactly 153 first-to-sixth-prize assignments
- Exactly 188 participant-reward assignments
- No virtual or disqualified player records
- Correct boundary mapping for every prize rank
- All seven supplied voucher images render
- Common Malaysian phone-number formats resolve to the same participant
- Public lookup requires exact normalized matching
- Public responses do not leak participant lists, email addresses, or unrelated contacts
- Admin routes reject unauthenticated access
- Search and filters return correct records
- A redemption can succeed only once, including concurrent attempts
- Redemption is rejected after 30 September 2026 at 11:59 PM Malaysia time
- Redeemed records remain marked as redeemed after expiry
- Player and admin pages work on mobile and desktop

## Completion Criteria

The feature is complete when a real participant can look up and view the correct voucher and terms, staff can find and redeem that participant exactly once through the protected admin page, the public status updates after redemption, and all eligibility, privacy, concurrency, and expiry checks pass.
