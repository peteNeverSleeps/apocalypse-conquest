# Phase 3: Vault Command Core Gating & Upgrade Locks

> **Depends on:** Phase 2 (tab bar, screen routing, placeholders all working)
> **Delivers:** Building upgrade requirements tied to Vault Command Core level. Locked upgrades show clear, mobile-friendly reason text.

---

## Project Context

**Apocalypse Conquest** is a mobile-first idle clicker / kingdom-builder with a post-apocalyptic theme. Full design details are in `docs/GAME_DESIGN.md`.

After Phase 2, the app has:
- Fixed top resource bar (Scrap, Rations, Fuel Cells, Tech Parts)
- Fixed bottom tab bar (Outpost, Research, Squads, Wasteland, Events)
- Outpost tab: Vault Command Core card, SCAVENGE button, 6 building cards with instant upgrades
- Placeholder content on Research, Squads, Wasteland, Events tabs
- 1-second tick loop for passive resources
- localStorage save/load

### Key Code Locations

| File | Contains |
|---|---|
| `src/game/buildings.ts` | Building definitions including `requiresVaultCore` field |
| `src/game/engine.ts` | `canAfford()`, `getUpgradeCost()`, upgrade logic |
| `src/game/state.ts` | `GameState` type, `BuildingState`, save/load |
| `src/components/BuildingCard.tsx` | Building card UI with upgrade button |
| `src/components/VaultCoreCard.tsx` | Vault Core card with upgrade button |
| `src/app/page.tsx` | Main page, game state, upgrade handler |

### Resource & Building IDs

- Resources: `scrap`, `rations`, `fuelCells`, `techParts`
- Buildings: `vaultCore`, `scrapProcessor`, `hydroponicsPod`, `reactorBay`, `techLab`, `perimeterGate`

---

## Requirements

### 1. Gating Rules

No non-core building can be upgraded to a level higher than the current Vault Command Core level. Additionally, specific buildings have minimum Vault Core level thresholds to upgrade past level 1:

| Building | Rule | Details |
|---|---|---|
| `scrapProcessor` | Level capped at Vault Core level | No additional threshold |
| `hydroponicsPod` | Level capped at Vault Core level | No additional threshold |
| `reactorBay` | Level capped at Vault Core level | Upgrades past level 1 require Vault Core >= 2 |
| `techLab` | Level capped at Vault Core level | Upgrades past level 1 require Vault Core >= 3 |
| `perimeterGate` | Level capped at Vault Core level | Upgrades past level 1 require Vault Core >= 4 |

**Example scenarios:**
- Vault Core is level 3. Scrap Processor can upgrade to level 3 max. Tech Lab can upgrade to level 1 (because level 2 requires Vault Core >= 3, but the cap also limits to 3, so Tech Lab can go to level 3). Perimeter Gate is locked at level 0 or 1 (level 2 requires Core >= 4).
- Vault Core is level 1. Only Scrap Processor and Hydroponics Pod can reach level 1. Reactor Bay, Tech Lab, and Perimeter Gate cannot upgrade past level 0 (or cannot be built).

### 2. Vault Command Core Cost Scaling

The Vault Command Core already has `costGrowth: 1.25` (from Phase 1 building definitions). Verify this is meaningfully steeper than other buildings (which use 1.15--1.20). If the building definitions don't reflect this, update them.

### 3. Engine Functions

Add or update in `src/game/engine.ts`:

- **`canUpgrade(state, buildingId)`** -- returns `{ allowed: boolean; reason?: string }`
  - Check 1: Is the building already at max level for Vault Core? -> `"Requires Vault Command Core level X"`
  - Check 2: Does the building meet its `requiresVaultCore` threshold? -> `"Requires Vault Command Core level X"`
  - Check 3: Can the player afford the cost? -> `"Not enough [Resource]"` (name the first missing resource)
  - If all checks pass: `{ allowed: true }`

### 4. UI Changes -- Building Card

Update `BuildingCard.tsx`:

- Call `canUpgrade()` to determine button state.
- When `allowed` is `false`:
  - Disable the UPGRADE button (reduced opacity, no pointer events).
  - Display the `reason` string as small text below the button.
  - Reason text must be:
    - Font size ~12px, dimmed color (`--color-text-dim` or `--color-danger`)
    - Single line that does **not** overflow horizontally on a 320px screen
    - Truncated with ellipsis if it would overflow (though it shouldn't with these short strings)
- When `allowed` is `true`:
  - UPGRADE button is fully active (accent color, full opacity).
  - No reason text shown.

### 5. UI Changes -- Vault Core Card

The Vault Command Core card follows the same pattern but only checks affordability (it has no Vault Core requirement for itself). Show "Not enough [Resource]" when locked.

### 6. Visual Polish

- Locked buildings (level 0 with requirements not met) should appear slightly dimmed or have a "locked" badge/overlay to communicate they are not yet available.
- The overall card layout must not shift or jump when reason text appears/disappears.

---

## Gating Rules Reference Table

This table summarizes every check. The engine should use the building definitions' `requiresVaultCore` field plus the "cannot exceed Core level" global rule.

| Building | `requiresVaultCore` | Additional cap |
|---|---|---|
| `vaultCore` | -- | None (self) |
| `scrapProcessor` | 1 | Cannot exceed Core level |
| `hydroponicsPod` | 1 | Cannot exceed Core level |
| `reactorBay` | 2 | Cannot exceed Core level |
| `techLab` | 3 | Cannot exceed Core level |
| `perimeterGate` | 4 | Cannot exceed Core level |

---

## Files to Modify

| File | Changes |
|---|---|
| `src/game/engine.ts` | Add `canUpgrade(state, buildingId)` function returning `{ allowed, reason }` |
| `src/game/buildings.ts` | Verify `requiresVaultCore` values match the table above; adjust `costGrowth` for Vault Core if needed |
| `src/components/BuildingCard.tsx` | Use `canUpgrade()` result to disable button and show reason text |
| `src/components/BuildingCard.module.css` | Add styles for disabled state and reason text |
| `src/components/VaultCoreCard.tsx` | Use `canUpgrade()` for affordability check, show reason when locked |
| `src/components/VaultCoreCard.module.css` | Add disabled/reason styles if needed |
| `src/app/page.tsx` | Pass necessary state to `canUpgrade()` calls (may already be handled by prop drilling) |

---

## Acceptance Criteria

- [ ] Scrap Processor and Hydroponics Pod cannot be upgraded past the current Vault Core level
- [ ] Reactor Bay cannot be upgraded past level 1 until Vault Core reaches level 2
- [ ] Tech Lab cannot be upgraded past level 1 until Vault Core reaches level 3
- [ ] Perimeter Gate cannot be upgraded past level 1 until Vault Core reaches level 4
- [ ] No building (except Vault Core) can exceed Vault Core level
- [ ] Disabled upgrade buttons show a clear reason string (e.g., "Requires Vault Command Core level 4")
- [ ] "Not enough [Resource]" shows when player lacks resources but gating is met
- [ ] Reason text fits on screen at 320px width without horizontal overflow
- [ ] Vault Command Core's own upgrade button only checks affordability
- [ ] Vault Command Core cost growth is noticeably steeper than other buildings
- [ ] Locked/unavailable buildings (level 0, requirements not met) appear visually dimmed
- [ ] No layout shifts when reason text appears or disappears
- [ ] All existing Phase 1 and Phase 2 functionality still works (tick loop, tabs, save/load)
