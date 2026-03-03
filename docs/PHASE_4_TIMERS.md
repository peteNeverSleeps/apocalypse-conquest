# Phase 4: Single Global Build Slot & Countdown Timers

> **Depends on:** Phase 3 (Vault Core gating, locked upgrade reasons all working)
> **Delivers:** Conquest-style timed upgrades with a single global build slot. Only one building can upgrade at a time. The UI shows countdown timers, and all other upgrade buttons are disabled while a build is in progress. Timers persist across page refreshes.

---

## Project Context

**Apocalypse Conquest** is a mobile-first idle clicker / kingdom-builder with a post-apocalyptic theme. Full design details are in `docs/GAME_DESIGN.md`.

After Phase 3, the app has:
- Fixed top resource bar, fixed bottom tab bar (5 tabs)
- Outpost tab with Vault Core card, SCAVENGE button, 6 building cards
- Vault Core gating: buildings can't exceed Core level, tier-specific thresholds enforced
- Disabled upgrade buttons with reason text
- Instant upgrades (resources deducted, level incremented immediately)
- 1-second tick loop, localStorage save/load

### Key Code Locations

| File | Contains |
|---|---|
| `src/game/state.ts` | `GameState` type, save/load |
| `src/game/engine.ts` | `canUpgrade()`, `getUpgradeCost()`, `tickResources()` |
| `src/game/buildings.ts` | Building definitions with `baseBuildTimeSec`, `timeGrowth` |
| `src/components/BuildingCard.tsx` | Building card with upgrade button + reason text |
| `src/components/VaultCoreCard.tsx` | Vault Core card with upgrade button |
| `src/app/page.tsx` | Main page, game state, upgrade handler, tick loop |

### Building IDs

`vaultCore`, `scrapProcessor`, `hydroponicsPod`, `reactorBay`, `techLab`, `perimeterGate`

---

## Requirements

### 1. State Changes

Add to `GameState` in `src/game/state.ts`:

```typescript
interface ActiveUpgrade {
  buildingId: BuildingId;
  startTime: number;    // Date.now() when upgrade started
  endTime: number;      // Date.now() + durationMs
  durationSec: number;  // total duration in seconds
}

// Add to GameState:
interface GameState {
  // ... existing fields ...
  activeUpgrade: ActiveUpgrade | null;
}
```

### 2. Timer Formula

The build time for upgrading a building from its current level to the next level:

```
durationSec = baseBuildTimeSec * (timeGrowth ^ (currentLevel)) * buildTimeMult
```

- `baseBuildTimeSec` and `timeGrowth` come from the building definition in `buildings.ts`
- `buildTimeMult` comes from `state.multipliers.buildTimeMult` (starts at 1.0, reduced by research in Phase 6)
- The result is the number of seconds the upgrade takes

Reference values from Phase 1 building definitions:

| Building | baseBuildTimeSec | timeGrowth | Level 1->2 duration | Level 5->6 duration |
|---|---|---|---|---|
| vaultCore | 60 | 1.15 | 69s | ~121s |
| scrapProcessor | 15 | 1.12 | 17s | ~26s |
| hydroponicsPod | 15 | 1.12 | 17s | ~26s |
| reactorBay | 20 | 1.12 | 22s | ~35s |
| techLab | 25 | 1.14 | 29s | ~48s |
| perimeterGate | 30 | 1.15 | 35s | ~60s |

### 3. Upgrade Flow (replaces instant upgrades)

When the player taps UPGRADE on a building:

1. **Pre-checks** (same as Phase 3): `canUpgrade()` must return `{ allowed: true }`. Additionally, `activeUpgrade` must be `null` (no build in progress).
2. **Deduct resources** immediately (same as before).
3. **Set `activeUpgrade`:**
   ```typescript
   activeUpgrade = {
     buildingId: building.id,
     startTime: Date.now(),
     endTime: Date.now() + (durationSec * 1000),
     durationSec: durationSec,
   }
   ```
4. **Save state** immediately (so the timer persists on refresh).
5. The building's level does **not** increment yet.

### 4. Timer Completion

On each tick (1-second interval), check if `activeUpgrade` exists and `Date.now() >= activeUpgrade.endTime`:

1. Find the building by `activeUpgrade.buildingId`.
2. Increment the building's level by 1.
3. Recompute Power.
4. Set `activeUpgrade = null`.
5. Save state.

### 5. Timer Restoration on Page Load

When loading saved state:

- If `activeUpgrade` is not null, check if `Date.now() >= activeUpgrade.endTime`:
  - **Yes:** The upgrade finished while the page was closed. Immediately complete it (increment level, clear `activeUpgrade`).
  - **No:** The timer is still running. Keep `activeUpgrade` as-is; the tick loop will count it down.

### 6. UI -- Vault Command Core Card

When `activeUpgrade` is not null, show a prominent timer panel inside the Vault Core card:

```
┌──────────────────────────────┐
│  VAULT COMMAND CORE  Lv 3    │
│  Power: 1,247                │
│                              │
│  ⏱ UPGRADE IN PROGRESS      │
│  Scrap Processor  02:34      │
│  ████████░░░░░  65%          │
└──────────────────────────────┘
```

- Show the building name being upgraded.
- Show a `mm:ss` countdown (time remaining).
- Show a progress bar (percentage complete based on elapsed vs total duration).
- This replaces or sits alongside the Vault Core's own upgrade button area.

### 7. UI -- Building Cards

**Building currently upgrading:**
- Show "Upgrading... mm:ss" in place of the upgrade button.
- Optionally show a small progress bar on the card.

**All other buildings (while any upgrade is active):**
- Disable the UPGRADE button.
- Show reason text: `"Builder busy"` or `"Upgrade in progress"`.

**When no upgrade is active:**
- Revert to Phase 3 behavior (gating checks, affordability checks).

### 8. `canUpgrade()` Update

Update `canUpgrade()` in `src/game/engine.ts` to add a new first check:

- If `state.activeUpgrade !== null`, return `{ allowed: false, reason: "Upgrade in progress" }`.
- Then proceed with existing Vault Core gating and affordability checks.

### 9. Timer Display Helper

Add a utility function (e.g., in `src/game/engine.ts` or a new `src/game/utils.ts`):

```typescript
function formatCountdown(remainingMs: number): string {
  const totalSec = Math.max(0, Math.ceil(remainingMs / 1000));
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  return `${min.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`;
}
```

### 10. Persistence

- `activeUpgrade` must be included in the serialized save data.
- On load, timestamps (`startTime`, `endTime`) are absolute (Date.now()-based), so they survive refresh naturally.
- Ensure `saveGame()` and `loadGame()` handle the `activeUpgrade` field (including `null`).

---

## Files to Modify

| File | Changes |
|---|---|
| `src/game/state.ts` | Add `ActiveUpgrade` type, add `activeUpgrade` field to `GameState`, update save/load/initial state |
| `src/game/engine.ts` | Add `getBuildDuration()`, update `canUpgrade()` with build-slot check, add `formatCountdown()`, add timer completion logic |
| `src/components/VaultCoreCard.tsx` | Show active upgrade timer panel with countdown + progress bar |
| `src/components/VaultCoreCard.module.css` | Styles for timer panel, progress bar |
| `src/components/BuildingCard.tsx` | Show "Upgrading... mm:ss" on active building, "Upgrade in progress" on others |
| `src/components/BuildingCard.module.css` | Styles for upgrading state |
| `src/app/page.tsx` | Update upgrade handler to set `activeUpgrade` instead of instant level-up; add timer completion check in tick loop; handle timer restoration on load |

---

## Acceptance Criteria

- [ ] Tapping UPGRADE deducts resources immediately but does NOT increment level yet
- [ ] A countdown timer appears on the Vault Core card showing building name, mm:ss, and progress bar
- [ ] The building being upgraded shows "Upgrading... mm:ss" on its card
- [ ] All other UPGRADE buttons are disabled with "Upgrade in progress" reason text
- [ ] When the timer reaches zero, the building level increments and the timer clears
- [ ] After completion, all upgrade buttons return to normal gating/affordability checks
- [ ] Refreshing the page mid-timer restores the countdown correctly (no time lost)
- [ ] If the timer would have finished while the page was closed, the upgrade completes immediately on load
- [ ] The timer uses the formula: `baseBuildTimeSec * timeGrowth^(level) * buildTimeMult`
- [ ] Only one upgrade can be active at a time (single build slot)
- [ ] Auto-save fires immediately when an upgrade starts
- [ ] All Phase 1/2/3 functionality still works (tick loop, tabs, gating, save/load)
- [ ] Timer UI fits within 320px viewport without overflow
