# Phase 5: Offline Progress & "While You Were Away" Modal

> **Depends on:** Phase 4 (build timers, single global build slot, timer persistence all working)
> **Delivers:** When the player returns after being away, the game calculates resources they would have earned passively, caps gains at 8 hours, and shows a themed dismissible modal summarizing what they gained.

---

## Project Context

**Apocalypse Conquest** is a mobile-first idle clicker / kingdom-builder with a post-apocalyptic theme. Full design details are in `docs/GAME_DESIGN.md`.

After Phase 4, the app has:
- Fixed top resource bar, fixed bottom tab bar (5 tabs)
- Outpost tab: Vault Core card (with active upgrade timer), SCAVENGE button, building cards
- Vault Core gating with locked reason text
- Single global build slot with countdown timers that persist across refreshes
- Timer completion on load if the upgrade finished while the page was closed
- 1-second tick loop, localStorage save/load

### Key Code Locations

| File | Contains |
|---|---|
| `src/game/state.ts` | `GameState` type (includes `lastSavedAt`), save/load |
| `src/game/engine.ts` | `tickResources()`, `getOutputPerSec()`, timer completion logic |
| `src/game/buildings.ts` | Building definitions |
| `src/app/page.tsx` | Main page, game state, tick loop, load handler |

### Important State Fields

- `state.lastSavedAt` -- `Date.now()` timestamp, updated on every save
- `state.resources` -- `{ scrap, rations, fuelCells, techParts }`
- `state.buildings` -- record of building states with levels
- `state.multipliers.outputMult` -- global output multiplier (starts at 1.0)
- `state.activeUpgrade` -- current build timer or `null`

---

## Requirements

### 1. Offline Gain Calculation

Add a function to `src/game/engine.ts`:

```typescript
interface OfflineGains {
  scrap: number;
  rations: number;
  fuelCells: number;
  techParts: number;
  elapsedSec: number;
  cappedSec: number;
}

function calculateOfflineGains(state: GameState, now: number): OfflineGains
```

**Logic:**

1. Compute `elapsedMs = now - state.lastSavedAt`.
2. Convert to seconds: `elapsedSec = elapsedMs / 1000`.
3. Cap at 8 hours: `cappedSec = Math.min(elapsedSec, 8 * 60 * 60)` (28,800 seconds).
4. For each building, compute its output per second at its **current level** using `getOutputPerSec()` (with `state.multipliers.outputMult`).
5. Multiply each resource's total output/sec by `cappedSec` to get the total offline gain per resource.
6. Return the gains and timing info.

**Important edge cases:**
- If `lastSavedAt` is missing or in the future, treat `elapsedSec` as 0 (no offline gains).
- If `elapsedSec` is less than 60 seconds (1 minute), skip showing the modal (gains are negligible).
- The offline calculation uses the building levels as they were at save time. If a build timer completed while offline (handled in Phase 4), process the timer completion **first**, then calculate offline gains based on the updated levels for the remaining time. Alternatively, for simplicity, use the post-timer-completion levels for the entire offline duration (acceptable approximation for MVP).

### 2. Applying Offline Gains on Load

In the app's initialization flow (in `src/app/page.tsx` or wherever state is loaded):

1. Load saved state from localStorage.
2. Process any completed build timer (Phase 4 logic -- already exists).
3. Call `calculateOfflineGains(state, Date.now())`.
4. Add the gains to `state.resources`.
5. Update `state.lastSavedAt = Date.now()`.
6. Save the updated state immediately.
7. If gains are non-trivial (elapsed >= 60 seconds), set a flag to show the "While You Were Away" modal.

### 3. `lastSavedAt` Management

Ensure `lastSavedAt` is updated:
- On every auto-save (already every 30 seconds from Phase 1).
- Immediately after applying offline gains.
- On manual save if one exists.
- On page unload/visibility-change (add a `beforeunload` or `visibilitychange` listener that saves state).

Add a `visibilitychange` listener:
- When the page becomes hidden (`document.visibilityState === 'hidden'`), save immediately.
- When the page becomes visible again, optionally recalculate a mini offline gain for the hidden period.

### 4. "While You Were Away" Modal

Create a new component: `src/components/OfflineModal.tsx`

**Design:**

```
┌──────────────────────────────┐
│                              │
│    ⚠ WHILE YOU WERE AWAY    │
│                              │
│  Your vault kept producing:  │
│                              │
│  +1,247  Scrap               │
│  +  834  Rations             │
│  +  412  Fuel Cells          │
│  +  198  Tech Parts          │
│                              │
│  (Away for 4h 23m)           │
│                              │
│  [ ══ CLAIM RESOURCES ══ ]   │
│                              │
└──────────────────────────────┘
```

**Requirements:**
- Semi-transparent dark overlay behind the modal (blocks interaction with game).
- Modal is centered vertically and horizontally.
- Max width ~320px so it fits any mobile screen.
- Post-apocalyptic styling: dark panel, accent border, gritty feel.
- Shows each resource gain on its own line with the resource name.
- Shows how long the player was away in human-readable format (e.g., "4h 23m", "7h 59m", "45m").
- A single **"CLAIM RESOURCES"** button dismisses the modal.
- Tapping outside the modal also dismisses it.
- The modal only appears once per load (not on every tab switch or re-render).
- Resources are already added to state before the modal shows (the modal is informational).

### 5. Duration Formatting

Add a helper function:

```typescript
function formatDuration(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}
```

### 6. Number Formatting

Resource gains in the modal should be formatted with commas for readability (e.g., `1,247` not `1247`). Use `toLocaleString()` or a simple formatter. Round to whole numbers for the modal display.

---

## Files to Create or Modify

| File | Action | Purpose |
|---|---|---|
| `src/game/engine.ts` | **Modify** | Add `calculateOfflineGains()`, `formatDuration()` |
| `src/game/state.ts` | **Modify** | Ensure `lastSavedAt` is always set on save; add visibility-change save hook if state module handles persistence events |
| `src/components/OfflineModal.tsx` | **Create** | "While You Were Away" modal component |
| `src/components/OfflineModal.module.css` | **Create** | Modal styles (overlay, centering, post-apoc theme) |
| `src/app/page.tsx` | **Modify** | Add offline gain calculation on load, show/hide modal state, add `visibilitychange` and `beforeunload` save listeners |

---

## Acceptance Criteria

- [ ] Closing the tab for 5 minutes and reopening grants ~5 minutes of passive resource income
- [ ] Offline gains are correctly calculated based on building levels and output multipliers
- [ ] Offline gains are capped at 8 hours (closing for 24 hours grants only 8 hours of resources)
- [ ] A "While You Were Away" modal appears on load showing gains for each resource
- [ ] The modal shows how long the player was away in a readable format (e.g., "4h 23m")
- [ ] Resource numbers in the modal are formatted with commas
- [ ] The modal has a "CLAIM RESOURCES" button that dismisses it
- [ ] Tapping outside the modal also dismisses it
- [ ] The modal does not appear if the player was away less than 60 seconds
- [ ] The modal only appears once per page load
- [ ] `lastSavedAt` is updated on every auto-save
- [ ] A `visibilitychange` or `beforeunload` listener saves state when the player leaves
- [ ] If a build timer completed while offline, it is processed before offline gains are calculated
- [ ] The modal fits on a 320px viewport without overflow
- [ ] All Phase 1--4 functionality still works (tick loop, tabs, gating, timers, save/load)
