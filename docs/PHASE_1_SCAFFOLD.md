# Phase 1: Mobile-First Scaffold, Data Model & Game Loop

> **Depends on:** Nothing (this is the first phase)
> **Delivers:** A playable single-page idle clicker with passive resource generation, tap-to-scavenge, building upgrades (instant), and localStorage persistence.

---

## Project Context

You are building **Apocalypse Conquest**, a mobile-first idle clicker / kingdom-builder game. The full game design document is in `docs/GAME_DESIGN.md` -- refer to it for theme details, faction lore, and long-term roadmap. This phase focuses only on the foundational scaffold.

### Theme (quick reference)

- **Setting:** Post-apocalyptic vault survivors rebuilding after "the Fall"
- **Aesthetic:** Fallout 3 grit + RE4 rural horror + GoT Conquest empire-building
- **UI feel:** Dark background, gritty panel borders, amber/orange warning accents, readable sans-serif text

### Naming (quick reference)

| Concept | Code ID | Display Name |
|---|---|---|
| Keep | `vaultCore` | Vault Command Core |
| Resource 1 | `scrap` | Scrap |
| Resource 2 | `rations` | Rations |
| Resource 3 | `fuelCells` | Fuel Cells |
| Resource 4 | `techParts` | Tech Parts |
| Building 1 | `scrapProcessor` | Scrap Processor |
| Building 2 | `hydroponicsPod` | Hydroponics Pod |
| Building 3 | `reactorBay` | Reactor Bay |
| Building 4 | `techLab` | Tech Lab |
| Building 5 | `perimeterGate` | Perimeter Gate |

---

## Tech Stack

| Layer | Choice |
|---|---|
| Framework | Next.js (App Router) |
| Language | TypeScript (strict) |
| Styling | CSS Modules (no external UI libraries) |
| Persistence | localStorage with versioned schema |

---

## Architecture

Separate game logic from UI from day one:

```
src/
  game/
    state.ts         -- TypeScript types, initial state factory, save/load/reset
    engine.ts        -- tick loop, resource calculations, upgrade cost/affordability
    buildings.ts     -- building definition data (costs, growth rates, outputs)
  components/
    ResourceBar.tsx  -- fixed top bar showing 4 resource counts
    VaultCoreCard.tsx -- Vault Command Core level + total Power
    BuildingCard.tsx -- one card per building: level, output, cost, upgrade button
  app/
    layout.tsx       -- HTML shell, mobile viewport meta, safe-area CSS
    page.tsx         -- single-page entry, mounts game loop and renders UI
    globals.css      -- CSS variables, base reset, post-apoc color palette
```

**Rule:** All math and state mutation lives in `src/game/`. Components only read state and call action functions.

---

## Detailed Requirements

### 1. Project Setup

- Initialize a Next.js project with App Router and TypeScript.
- Configure `globals.css` with:
  - Dark background (`#1a1a1a` or similar)
  - CSS variables for the post-apoc palette: `--color-bg`, `--color-panel`, `--color-accent` (amber/orange), `--color-text`, `--color-text-dim`, `--color-danger`
  - Safe-area padding using `env(safe-area-inset-top)`, `env(safe-area-inset-bottom)`
  - Base font: system sans-serif stack
- Set viewport meta for mobile: `width=device-width, initial-scale=1, viewport-fit=cover`

### 2. Game State Types (`src/game/state.ts`)

```typescript
type ResourceId = 'scrap' | 'rations' | 'fuelCells' | 'techParts';

type BuildingId = 'vaultCore' | 'scrapProcessor' | 'hydroponicsPod'
               | 'reactorBay' | 'techLab' | 'perimeterGate';

interface BuildingState {
  id: BuildingId;
  level: number;
}

interface GameState {
  resources: Record<ResourceId, number>;
  buildings: Record<BuildingId, BuildingState>;
  multipliers: {
    outputMult: number;       // starts at 1.0
    scavengeMult: number;     // starts at 1.0
    buildTimeMult: number;    // starts at 1.0 (used in Phase 4)
  };
  power: number;              // computed on each tick
  lastSavedAt: number;        // Date.now() timestamp
  schemaVersion: number;      // increment on breaking changes
}
```

### 3. Building Definitions (`src/game/buildings.ts`)

Each building has static data. Suggested starting values:

| Building | baseCost | costGrowth | baseOutputPerSec | baseBuildTimeSec | timeGrowth | requiresVaultCore |
|---|---|---|---|---|---|---|
| vaultCore | `{scrap:100, rations:50, fuelCells:30, techParts:20}` | 1.25 | `{}` (no output) | 60 | 1.15 | 0 |
| scrapProcessor | `{scrap:30, rations:10}` | 1.15 | `{scrap:1}` | 15 | 1.12 | 1 |
| hydroponicsPod | `{scrap:25, rations:15}` | 1.15 | `{rations:1}` | 15 | 1.12 | 1 |
| reactorBay | `{scrap:40, fuelCells:10}` | 1.15 | `{fuelCells:0.5}` | 20 | 1.12 | 2 |
| techLab | `{scrap:50, techParts:10}` | 1.18 | `{techParts:0.3}` | 25 | 1.14 | 3 |
| perimeterGate | `{scrap:60, rations:20, fuelCells:15}` | 1.20 | `{}` (adds Power) | 30 | 1.15 | 4 |

These values are suggestions -- adjust for feel, but keep the formulas and shape consistent.

### 4. Game Engine (`src/game/engine.ts`)

Implement the following pure functions:

- **`getUpgradeCost(buildingDef, currentLevel)`** -- returns `Record<ResourceId, number>` using `baseCost * (costGrowth ^ level)`
- **`getOutputPerSec(buildingDef, currentLevel, outputMult)`** -- returns `Record<ResourceId, number>` using `baseOutputPerSec * level * outputMult`
- **`canAfford(resources, cost)`** -- boolean check
- **`computePower(buildings)`** -- sum of all building levels (simple for now)
- **`subtractResources(resources, cost)`** -- returns new resources object
- **`tickResources(state)`** -- adds 1 second of all building outputs to resources, returns new resources

### 5. Game Loop

- Use `setInterval` at 1000ms (1-second tick).
- Each tick: call `tickResources`, update `power`, trigger a React state update.
- Auto-save to localStorage every 30 seconds.

### 6. Scavenge Action

- A large, prominent button labeled **"SCAVENGE"** centered below the Vault Core card.
- Each tap adds `+1 * scavengeMult` to Scrap.
- Minimum 44px tall tap target.
- Brief visual feedback on tap (CSS active state or small animation).

### 7. Building Cards

- Rendered as a vertical scrollable list of cards.
- Each card shows:
  - Building name and level
  - Output per second (e.g., "+1.5 scrap/sec") or "Defense" for Perimeter Gate
  - Next upgrade cost (list each resource required)
  - **[UPGRADE]** button
- Clicking UPGRADE: check `canAfford`, subtract resources, increment level, recompute power.
- If the player cannot afford it, the button should appear disabled with reduced opacity.

### 8. Vault Command Core Card

- Displayed prominently above the building list.
- Shows: "Vault Command Core", current level, total Power.
- Has its own UPGRADE button following the same logic.

### 9. Resource Bar (Fixed Top)

- Fixed to the top of the viewport.
- Displays all 4 resources with an icon/label and current value (rounded to 1 decimal).
- Compact layout: 4 items in a row, text small but readable.

### 10. Persistence (`src/game/state.ts`)

- **`saveGame(state)`** -- serialize to JSON, store under key `"apocalypse-conquest-save"` in localStorage.
- **`loadGame()`** -- parse JSON, validate `schemaVersion`, return state or `null` on failure.
- **`getInitialState()`** -- returns a fresh starting state (all buildings level 0 except vaultCore level 1, all resources 0).
- **`resetGame()`** -- clears localStorage key, reloads page.
- Include a small "Reset Save" dev button in the UI (bottom of page or settings area).

### 11. Mobile Layout

- The overall page structure is:
  1. Fixed top resource bar
  2. Scrollable center: Vault Core card, SCAVENGE button, building cards
  3. (No bottom tab bar yet -- that comes in Phase 2)
- No horizontal scroll. Everything fits within 320px minimum width.
- Use CSS Modules for component-scoped styles.

---

## Files to Create

| File | Purpose |
|---|---|
| `src/game/state.ts` | Types, initial state, save/load/reset |
| `src/game/engine.ts` | Tick logic, cost/output/power calculations |
| `src/game/buildings.ts` | Building definition data |
| `src/components/ResourceBar.tsx` | Fixed top resource display |
| `src/components/ResourceBar.module.css` | Styles for resource bar |
| `src/components/VaultCoreCard.tsx` | Vault Core level + power display + upgrade |
| `src/components/VaultCoreCard.module.css` | Styles |
| `src/components/BuildingCard.tsx` | Per-building card with upgrade button |
| `src/components/BuildingCard.module.css` | Styles |
| `src/app/layout.tsx` | HTML shell, viewport meta, global styles import |
| `src/app/page.tsx` | Main page: game loop, state management, renders all components |
| `src/app/globals.css` | CSS variables, reset, dark theme, safe-area |

---

## Acceptance Criteria

- [ ] `npm run dev` starts without errors
- [ ] Single page renders at `/` with dark post-apocalyptic theme
- [ ] Resource bar at top shows Scrap, Rations, Fuel Cells, Tech Parts (all start at 0)
- [ ] Vault Command Core card shows level 1 and Power
- [ ] SCAVENGE button adds Scrap on each tap
- [ ] Building cards list all 6 buildings with level, output, cost, and upgrade button
- [ ] Upgrading a building deducts correct resources and increments level
- [ ] Upgrade button is visually disabled when player cannot afford it
- [ ] Resources tick up every second based on building outputs
- [ ] Game auto-saves to localStorage every 30 seconds
- [ ] Refreshing the page restores saved state
- [ ] "Reset Save" button clears save and reloads with fresh state
- [ ] UI is usable on a 320px-wide viewport (no horizontal overflow)
- [ ] All game math lives in `src/game/`, not in components
