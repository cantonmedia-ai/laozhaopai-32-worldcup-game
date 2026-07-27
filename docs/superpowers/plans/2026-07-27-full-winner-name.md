# Full Winner Name Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Show the participant's complete registered name on a successful public prize lookup.

**Architecture:** Keep the existing API response shape and prize lookup flow. Change only the public-result mapper from a masked name to the original registered name; continue omitting email and phone fields.

**Tech Stack:** TypeScript, Next.js 16, Vitest, Vercel

## Global Constraints

- Return the full `players.name` value without masking.
- Never return email addresses or phone numbers from the public lookup API.
- Do not change staff redemption behavior.

---

### Task 1: Return the Full Registered Name

**Files:**
- Modify: `src/lib/prize-redemption-api.test.ts`
- Modify: `src/lib/prize-redemption-api.ts`

**Interfaces:**
- Consumes: `toPublicPrizeResult(input)` with `input.name: string`.
- Produces: `PublicPrizeResult.name` containing the unchanged registered name.

- [ ] **Step 1: Write the failing test**

Change the existing public-result assertion to:

```ts
expect(result.name).toBe("Deric Tan");
```

Keep the assertions proving that `email` and `whatsapp` are absent.

- [ ] **Step 2: Run the focused test and verify RED**

Run:

```powershell
npm test -- src/lib/prize-redemption-api.test.ts
```

Expected: FAIL because the current result is `D*******n`.

- [ ] **Step 3: Implement the minimal mapping change**

In `toPublicPrizeResult`, replace:

```ts
name: maskParticipantName(input.name),
```

with:

```ts
name: input.name,
```

Remove the now-unused `maskParticipantName` import from this file.

- [ ] **Step 4: Verify GREEN and regression safety**

Run:

```powershell
npm test
npx eslint src/lib/prize-redemption-api.ts src/lib/prize-redemption-api.test.ts
npm run build
```

Expected: all tests pass, changed-file lint passes, and the production build completes.

- [ ] **Step 5: Commit and deploy**

```powershell
git add src/lib/prize-redemption-api.ts src/lib/prize-redemption-api.test.ts
git commit -m "fix: show full winner name"
```

Merge the commit into `master`, deploy the `brainwave-games` Vercel project to production, and verify `https://games.brainwaveai.my/check-prize`.
