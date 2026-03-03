# Phase 2: Bottom Tab Bar & Screen Routing

> **Depends on:** Phase 1 (scaffold, game loop, building cards, save/load all working)
> **Delivers:** A fixed bottom tab bar with 5 tabs and client-side screen switching. Only the Outpost tab has real content; the other 4 show themed placeholders.

---

## Project Context

**Apocalypse Conquest** is a mobile-first idle clicker / kingdom-builder with a post-apocalyptic theme (Fallout 3 + RE4 + GoT Conquest). Full design details are in `docs/GAME_DESIGN.md`.

After Phase 1, the app has:
- A fixed top resource bar showing Scrap, Rations, Fuel Cells, Tech Parts
- A scrollable center with Vault Command Core card, SCAVENGE button, and building cards
- A 1-second tick loop for passive resource generation
- Instant building upgrades (no timers yet)
- localStorage save/load with versioning

### Existing File Structure (from Phase 1)

```
src/
  game/
    state.ts
    engine.ts
    buildings.ts
  components/
    ResourceBar.tsx + .module.css
    VaultCoreCard.tsx + .module.css
    BuildingCard.tsx + .module.css
  app/
    layout.tsx
    page.tsx
    globals.css
```

---

## Requirements

### 1. Bottom Tab Bar Component

Create a fixed bottom tab bar with exactly 5 tabs:

| Tab | Icon suggestion | Label |
|---|---|---|
| 1 | Shield / building | **Outpost** |
| 2 | Flask / book | **Research** |
| 3 | Crosshair / people | **Squads** |
| 4 | Map / compass | **Wasteland** |
| 5 | Calendar / bolt | **Events** |

- The tab bar is fixed to the bottom of the viewport, always visible.
- Use text labels (icons are optional but welcome if using simple Unicode or SVG).
- The active tab should be visually highlighted (brighter text, accent underline or background).
- Minimum 44px tap-target height per tab.
- Account for `env(safe-area-inset-bottom)` padding.

### 2. Tab State Management

- Manage the active tab via React state in the main page component (`page.tsx`).
- Switching tabs replaces the scrollable center content -- **no page navigation or URL changes**.
- The resource bar (top) remains visible across all tabs.
- The game loop (tick, auto-save) continues running regardless of which tab is active.

### 3. Tab Content

**Outpost tab** (default, active on load):
- Contains everything from Phase 1: Vault Command Core card, SCAVENGE button, building cards list.
- No changes to this content.

**Research tab** (placeholder):
- Centered card or panel with:
  - Title: "Research"
  - Three branch names listed: "Survival Systems", "Warfare Doctrine", "Fortification Engineering"
  - Subtitle: "Research unlocks coming soon"
- Styled to match the post-apocalyptic theme.

**Squads tab** (placeholder):
- Centered card with:
  - Title: "Squads"
  - Text: "Barracks Block required"
  - Subtitle: "Train squads to increase your Power"

**Wasteland tab** (placeholder):
- Centered card with:
  - Title: "Wasteland"
  - Text: "Territories & banners coming soon"
  - Subtitle: "Explore the ruins, claim resources, fight for control"

**Events tab** (placeholder):
- Centered card with:
  - Title: "Events"
  - Text: "Cult Night Raids and Banner Wars coming soon"
  - Subtitle: "Survive limited-time challenges for rare rewards"

### 4. Layout Adjustments

- The scrollable center area must now account for both the fixed top bar **and** the fixed bottom tab bar.
- Add bottom padding or margin so the last building card is not hidden behind the tab bar.
- The overall layout should be:

```
+-------------------------------+
|  RESOURCE BAR (fixed top)     |
+-------------------------------+
|                               |
|  [scrollable content area]    |
|  (changes per active tab)     |
|                               |
+-------------------------------+
|  TAB BAR (fixed bottom)       |
|  Outpost|Research|Squads|...  |
+-------------------------------+
```

### 5. Styling

- Tab bar background: dark panel color (`--color-panel` or slightly different from main bg).
- Active tab: accent color text/underline (`--color-accent`).
- Inactive tabs: dimmed text (`--color-text-dim`).
- Placeholder cards: same card style as building cards -- dark panel, subtle border, centered text.
- No horizontal overflow on any screen width down to 320px.

---

## Files to Create or Modify

| File | Action | Purpose |
|---|---|---|
| `src/components/TabBar.tsx` | **Create** | Bottom tab bar component |
| `src/components/TabBar.module.css` | **Create** | Tab bar styles |
| `src/components/PlaceholderScreen.tsx` | **Create** | Reusable placeholder card for inactive tabs |
| `src/components/PlaceholderScreen.module.css` | **Create** | Placeholder styles |
| `src/app/page.tsx` | **Modify** | Add tab state, render TabBar, switch center content per tab |
| `src/app/globals.css` | **Modify** | Add bottom safe-area variable if not present, adjust scroll area padding |

---

## Acceptance Criteria

- [ ] Bottom tab bar is visible and fixed on all screens
- [ ] Tapping a tab switches the center content instantly (no page reload)
- [ ] Outpost tab shows all Phase 1 gameplay (Vault Core, SCAVENGE, buildings)
- [ ] Research tab shows themed placeholder with branch names
- [ ] Squads tab shows themed placeholder
- [ ] Wasteland tab shows themed placeholder
- [ ] Events tab shows themed placeholder
- [ ] Active tab is visually distinct from inactive tabs
- [ ] Resource bar remains visible and updating on all tabs
- [ ] Game loop (tick + auto-save) runs on all tabs
- [ ] No content is hidden behind the tab bar (bottom padding is correct)
- [ ] Layout works on 320px-wide viewport without horizontal scroll
- [ ] Tab bar respects safe-area-inset-bottom for notched devices
