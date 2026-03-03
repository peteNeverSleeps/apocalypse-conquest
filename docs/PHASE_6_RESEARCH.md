# Phase 6: Research Tree (3 Branches, 9 Nodes)

> **Depends on:** Phase 5 (offline progress, "While You Were Away" modal all working)
> **Delivers:** A functional Research tab with 3 themed branches (Survival Systems, Warfare Doctrine, Fortification Engineering), each with 3 sequential tiers. Researching a node costs resources, and the resulting buffs are applied to all relevant game calculations. The UI is compact and mobile-friendly.

---

## Project Context

**Apocalypse Conquest** is a mobile-first idle clicker / kingdom-builder with a post-apocalyptic theme. Full design details are in `docs/GAME_DESIGN.md`.

After Phase 5, the app has:
- Fixed top resource bar, fixed bottom tab bar (5 tabs)
- Outpost tab: Vault Core card with build timer, SCAVENGE button, 6 building cards with gating
- Single global build slot with countdown timers
- Offline progress with 8-hour cap and "While You Were Away" modal
- Research tab currently shows a placeholder
- 1-second tick loop, localStorage save/load with `lastSavedAt`

### Key Code Locations

| File | Contains |
|---|---|
| `src/game/state.ts` | `GameState` type, `multipliers` object (`outputMult`, `scavengeMult`, `buildTimeMult`), save/load |
| `src/game/engine.ts` | `getOutputPerSec()` (uses `outputMult`), `calculateOfflineGains()`, `canUpgrade()`, `getBuildDuration()` (uses `buildTimeMult`) |
| `src/game/buildings.ts` | Building definitions |
| `src/components/PlaceholderScreen.tsx` | Current Research tab placeholder |
| `src/app/page.tsx` | Main page, game state, tab switching |

### Multipliers Already in State

The `GameState.multipliers` object was set up in Phase 1 with these fields:
- `outputMult: 1.0` -- multiplies all passive resource output (used in `getOutputPerSec()`)
- `scavengeMult: 1.0` -- multiplies scrap gained per SCAVENGE tap
- `buildTimeMult: 1.0` -- multiplies build timer duration (used in `getBuildDuration()`)

Research nodes modify these multipliers.

---

## Research Tree Design

### Branch 1: Survival Systems

Increases all passive resource output.

| Node | ID | Effect | Cost |
|---|---|---|---|
| Salvage Efficiency I | `survival_1` | `outputMult += 0.05` (+5%) | 200 Scrap, 50 Tech Parts |
| Salvage Efficiency II | `survival_2` | `outputMult += 0.05` (+10% total) | 500 Scrap, 150 Tech Parts, 80 Fuel Cells |
| Salvage Efficiency III | `survival_3` | `outputMult += 0.05` (+15% total) | 1200 Scrap, 400 Tech Parts, 200 Fuel Cells |

Prerequisite chain: `survival_1` -> `survival_2` -> `survival_3`

### Branch 2: Warfare Doctrine

Increases SCAVENGE tap income (flat addition to `scavengeMult`).

| Node | ID | Effect | Cost |
|---|---|---|---|
| Field Scavenging I | `warfare_1` | `scavengeMult += 1` (+1 scrap/tap) | 150 Scrap, 100 Fuel Cells |
| Field Scavenging II | `warfare_2` | `scavengeMult += 1` (+2 total) | 400 Scrap, 250 Fuel Cells, 100 Tech Parts |
| Field Scavenging III | `warfare_3` | `scavengeMult += 1` (+3 total) | 1000 Scrap, 600 Fuel Cells, 300 Tech Parts |

Prerequisite chain: `warfare_1` -> `warfare_2` -> `warfare_3`

### Branch 3: Fortification Engineering

Increases Perimeter Gate's Power contribution and reduces build times.

| Node | ID | Effect | Cost |
|---|---|---|---|
| Reinforced Gate I | `fortification_1` | Perimeter Gate power +5%; `buildTimeMult -= 0.05` (5% faster builds) | 250 Scrap, 80 Fuel Cells, 60 Tech Parts |
| Reinforced Gate II | `fortification_2` | Gate power +5% more (+10% total); `buildTimeMult -= 0.05` (10% faster) | 600 Scrap, 200 Fuel Cells, 150 Tech Parts |
| Reinforced Gate III | `fortification_3` | Gate power +5% more (+15% total); `buildTimeMult -= 0.05` (15% faster) | 1500 Scrap, 500 Fuel Cells, 350 Tech Parts |

Prerequisite chain: `fortification_1` -> `fortification_2` -> `fortification_3`

---

## Requirements

### 1. Research Definitions (`src/game/research.ts` -- new file)

Create a data file similar to `buildings.ts`:

```typescript
type ResearchId = 'survival_1' | 'survival_2' | 'survival_3'
               | 'warfare_1' | 'warfare_2' | 'warfare_3'
               | 'fortification_1' | 'fortification_2' | 'fortification_3';

type ResearchBranch = 'survival' | 'warfare' | 'fortification';

interface ResearchNodeDef {
  id: ResearchId;
  name: string;
  description: string;              // e.g. "+5% all resource output"
  branch: ResearchBranch;
  tier: 1 | 2 | 3;
  cost: Partial<Record<ResourceId, number>>;
  prerequisite: ResearchId | null;   // null for tier 1
  effect: {
    outputMult?: number;             // additive delta (e.g. 0.05)
    scavengeMult?: number;           // additive delta (e.g. 1)
    buildTimeMult?: number;          // additive delta (e.g. -0.05)
    gatePowerMult?: number;          // additive delta for perimeter gate power
  };
}
```

Export an array or record of all 9 nodes, plus a `RESEARCH_BRANCHES` object for UI grouping:

```typescript
const RESEARCH_BRANCHES: Record<ResearchBranch, { name: string; description: string }> = {
  survival: { name: 'Survival Systems', description: 'Increase passive resource output' },
  warfare: { name: 'Warfare Doctrine', description: 'Increase scavenging power' },
  fortification: { name: 'Fortification Engineering', description: 'Strengthen defenses, speed up builds' },
};
```

### 2. State Changes (`src/game/state.ts`)

Add to `GameState`:

```typescript
interface GameState {
  // ... existing fields ...
  research: Record<ResearchId, boolean>;  // true = unlocked
}
```

Initialize all research nodes as `false` in `getInitialState()`.

### 3. Engine Functions (`src/game/engine.ts`)

Add:

- **`canResearch(state, researchId)`** -- returns `{ allowed: boolean; reason?: string }`
  - Check 1: Already researched? -> `"Already researched"`
  - Check 2: Prerequisite met? -> `"Requires [prerequisite name]"`
  - Check 3: Can afford cost? -> `"Not enough [Resource]"`
  - If all pass: `{ allowed: true }`

- **`applyResearch(state, researchId)`** -- returns new state:
  - Set `state.research[researchId] = true`
  - Subtract costs from `state.resources`
  - Apply effects to `state.multipliers` (add deltas)
  - Return updated state

- **`recalculateMultipliers(state)`** -- recomputes `multipliers` from scratch based on all researched nodes. Useful on load to ensure consistency:
  - Start from base multipliers (1.0, 1.0, 1.0)
  - For each researched node, add its effect deltas
  - Return updated multipliers

Call `recalculateMultipliers()` on game load (after loading saved state) to guarantee multipliers are always consistent with research state.

### 4. Power Calculation Update

Update `computePower()` to include a bonus from Fortification Engineering research:

```
gatePowerBonus = perimeterGate.level * gatePowerMult
totalPower = sum(building.level) + gatePowerBonus + researchPowerBonus
```

Where `researchPowerBonus` = number of researched nodes (each researched node adds +1 Power as a small bonus).

### 5. Research Tab UI

Replace the Research tab placeholder with a real research screen.

**Layout (mobile-first, vertical scroll):**

```
┌──────────────────────────────┐
│  SURVIVAL SYSTEMS            │
│  Increase passive output     │
│                              │
│  ┌────────────────────────┐  │
│  │ Salvage Efficiency I   │  │
│  │ +5% all resource output│  │
│  │ 200 Scrap, 50 T.Parts │  │
│  │ [✓ RESEARCHED]         │  │
│  └────────────────────────┘  │
│  ┌────────────────────────┐  │
│  │ Salvage Efficiency II  │  │
│  │ +10% all resource output│ │
│  │ 500 Scrap, 150 T.Parts │ │
│  │ 80 Fuel Cells          │  │
│  │ [ UNLOCK ]             │  │
│  └────────────────────────┘  │
│  ┌────────────────────────┐  │
│  │ Salvage Efficiency III │  │
│  │ +15% all resource output│ │
│  │ 🔒 Requires Salvage II │  │
│  └────────────────────────┘  │
│                              │
│  WARFARE DOCTRINE            │
│  Increase scavenging power   │
│  ...                         │
│                              │
│  FORTIFICATION ENGINEERING   │
│  Strengthen defenses...      │
│  ...                         │
└──────────────────────────────┘
```

**Research node card states:**

1. **Researched** (green/completed):
   - Show a checkmark and "RESEARCHED" label
   - Dimmed or muted styling to indicate completion
   - No button

2. **Available** (can research now):
   - Show cost breakdown
   - Active "UNLOCK" button (accent color)
   - If player can't afford it, button is disabled with reason text (same pattern as building upgrades)

3. **Locked** (prerequisite not met):
   - Show lock icon or "Requires [prerequisite name]"
   - No cost shown (or dimmed)
   - No button (or fully disabled)

### 6. Mobile UX Rules

- Each branch is a collapsible section or a clearly separated vertical group (no horizontal scrolling).
- Cards are compact: name, one-line description, cost, button -- fits in ~80-100px height.
- Text never overflows on 320px width.
- The three branches scroll vertically within the center content area.
- Resource bar (top) and tab bar (bottom) remain fixed.

### 7. Buff Application Everywhere

After research, the modified multipliers must affect:

| Multiplier | Where it's used | Effect |
|---|---|---|
| `outputMult` | `getOutputPerSec()`, `calculateOfflineGains()` | All passive resource production |
| `scavengeMult` | SCAVENGE button handler | Scrap per tap |
| `buildTimeMult` | `getBuildDuration()` | Timer duration for upgrades |
| `gatePowerMult` | `computePower()` | Perimeter Gate power contribution |

Verify each of these integration points is correctly reading from `state.multipliers` (they should already be wired from earlier phases).

---

## Files to Create or Modify

| File | Action | Purpose |
|---|---|---|
| `src/game/research.ts` | **Create** | Research node definitions, branch metadata, `ResearchId` and `ResearchBranch` types |
| `src/game/state.ts` | **Modify** | Add `research` field to `GameState`, add `gatePowerMult` to multipliers, update initial state, update save/load |
| `src/game/engine.ts` | **Modify** | Add `canResearch()`, `applyResearch()`, `recalculateMultipliers()`, update `computePower()` |
| `src/components/ResearchScreen.tsx` | **Create** | Full Research tab UI with branches and node cards |
| `src/components/ResearchScreen.module.css` | **Create** | Styles for research branches and node cards |
| `src/components/ResearchNodeCard.tsx` | **Create** | Individual research node card component (researched / available / locked states) |
| `src/components/ResearchNodeCard.module.css` | **Create** | Node card styles |
| `src/app/page.tsx` | **Modify** | Replace Research placeholder with `ResearchScreen`, wire research action handler |

---

## Acceptance Criteria

- [ ] Research tab shows 3 branches with 3 nodes each (9 total)
- [ ] Each branch has a clear header (Survival Systems, Warfare Doctrine, Fortification Engineering)
- [ ] Tier 1 nodes are available from the start (if affordable)
- [ ] Tier 2 nodes require tier 1 in the same branch to be researched first
- [ ] Tier 3 nodes require tier 2 in the same branch to be researched first
- [ ] Tapping UNLOCK on an available node deducts resources and marks it as researched
- [ ] UNLOCK button is disabled with reason text when the player can't afford it
- [ ] Locked nodes show "Requires [prerequisite name]" and have no active button
- [ ] Researched nodes show a "RESEARCHED" state with checkmark
- [ ] Survival research increases passive resource output (visible in resource bar tick rates)
- [ ] Warfare research increases Scrap gained per SCAVENGE tap
- [ ] Fortification research reduces build timer durations and increases Perimeter Gate power
- [ ] Offline progress calculation uses the updated `outputMult`
- [ ] Research state persists in localStorage and restores correctly
- [ ] Multipliers are recalculated from research state on load (consistency guarantee)
- [ ] Power score includes research bonuses
- [ ] Research UI scrolls vertically and fits within 320px width
- [ ] All Phase 1--5 functionality still works

---

## What Comes Next

After Phase 6, the core MVP v1/v2 loop is complete. The next planned features are:

- **Banner Hall building** -- unlocks the Houses system at Vault Core level 7
- **House selection UI** -- pick a Warlord House for passive buffs
- **House buffs** -- affect resource output and Power
- **Cult Threat meter** -- escalating danger that triggers Night Raids (PvE events)
- **Squads system** -- training, squad power, Power contribution
- **Wasteland map** -- territory control, resource nodes

Phase markdown files for these features will be provided separately.
