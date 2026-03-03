# Apocalypse Conquest -- Game Design Document

> Master reference for all AI coding sessions. Feed this document alongside any phase file so the AI has full context on theme, naming, math, architecture, and UI expectations.

---

## 1. Vision & Tone

**Apocalypse Conquest** is a mobile-first idle clicker / kingdom-builder game in the style of *Game of Thrones: Conquest*, set in a post-apocalyptic world that blends three visual and narrative influences:

| Influence | What it contributes |
|---|---|
| Fallout 3 | Underground vault society, scavenging economy, retro-tech aesthetic, worn UI panels |
| Resident Evil 4 | Rural horror cults, unsettling faction rituals, creeping threat atmosphere |
| GoT: Conquest | Empire-building progression loop, timed upgrades, power score, alliance politics, house banners |

**Setting hook:** *"You are rebuilding civilization from an underground vault after the Fall. The surface is contested by Warlord Houses and fanatical Cults. Grow your Outpost, raise squads, choose allies, and conquer the Wasteland."*

All names, factions, and lore are **original IP** -- nothing is taken from any licensed property.

---

## 2. Core Game Loop

```
Player taps SCAVENGE
  -> gains Scrap
  -> spends resources to upgrade buildings
  -> buildings passively produce resources each second
  -> unlocks squads / defenses
  -> Power score climbs
  -> timed upgrades + research accelerate the loop
```

---

## 3. Resources

### 3.1 Core Resources (MVP)

| Resource | Description | Primary source building |
|---|---|---|
| **Scrap** | Salvaged metal and materials; universal building cost | Scrap Processor |
| **Rations** | Food packets / hydroponics yield; population & troop upkeep | Hydroponics Pod |
| **Fuel Cells** | Power for generators, vehicles, advanced production | Reactor Bay |
| **Tech Parts** | Electronics, weapon components, research materials | Tech Lab |

### 3.2 Future Resources (post-MVP)

| Resource | Purpose |
|---|---|
| Purified Water | Late-game gating, morale |
| Meds | Injury recovery, outbreak events |
| Ammo | Raid efficiency, squad actions |
| Sigils | House influence, diplomacy, banners |
| Relics | Cult risk-reward currency |
| Cores | Rare vault tech; elite research & squads |

---

## 4. Buildings

### 4.1 Core Buildings (MVP v1 -- 6 buildings)

| ID | Name | Output | Notes |
|---|---|---|---|
| `vaultCore` | Vault Command Core | -- | Keep equivalent. Level-gates everything. |
| `scrapProcessor` | Scrap Processor | Scrap/sec | Primary Scrap income. |
| `hydroponicsPod` | Hydroponics Pod | Rations/sec | Food supply, population support. |
| `reactorBay` | Reactor Bay | Fuel Cells/sec | Powers advanced facilities. |
| `techLab` | Tech Lab | Tech Parts/sec | Weapons, automation, research. |
| `perimeterGate` | Perimeter Gate | -- (Power) | Defense multiplier, unlocks traps later. |

### 4.2 Expansion Buildings (MVP v2+)

| ID | Name | Purpose |
|---|---|---|
| `barracksBlock` | Barracks Block | Train squads, troop cap |
| `bannerHall` | Banner Hall | Houses system, Sigils generation |
| `radioRelay` | Radio Relay | Coalitions, diplomacy, events |
| `infirmary` | Infirmary | Reduce downtime, meds production |
| `armory` | Armory | Ammo + squad upgrades |
| `sanctumScanner` | Sanctum Scanner | Detect cult activity, intel, "Purges" |

### 4.3 Building Data Shape

Every building object follows this schema:

```typescript
interface BuildingDef {
  id: string;
  name: string;
  description: string;
  baseCost: Record<ResourceId, number>;   // e.g. { scrap: 50, rations: 20 }
  costGrowth: number;                     // typically 1.15
  baseOutputPerSec: Record<ResourceId, number>; // e.g. { scrap: 1 }
  outputScaling: number;                  // output multiplied by level
  baseBuildTimeSec: number;               // seconds at level 1
  timeGrowth: number;                     // typically 1.12
  requiresVaultCore: number;              // minimum Vault Core level to build/upgrade
}
```

---

## 5. Math & Formulas

### 5.1 Upgrade Cost

```
cost(level) = baseCost * (costGrowth ^ (level - 1))
```

- `costGrowth`: 1.12 -- 1.20 for most buildings
- Vault Command Core uses a steeper growth (~1.25)

### 5.2 Output Per Second

```
output(level) = baseOutputPerSec * level * bonusMultipliers
```

- `bonusMultipliers` includes research buffs, house buffs, event multipliers
- Linear early; can shift to exponential tiers later

### 5.3 Build Timer

```
durationSec(level) = baseBuildTimeSec * (timeGrowth ^ (level - 1)) * buildTimeMultiplier
```

- `timeGrowth`: 1.10 -- 1.18
- `buildTimeMultiplier` starts at 1.0; reduced by Fortification Engineering research

### 5.4 Power Score

```
totalPower = sum(building.level for each building)
           + squadsPower
           + researchPower
           + fortificationBonus
```

Displayed prominently at all times.

---

## 6. Squads (Troops)

### 6.1 MVP Squad Types

| Name | Role | Tier |
|---|---|---|
| Scrap Militia | Cheap early units | 1 |
| Vault Rangers | Balanced defense | 2 |
| Reclaimer Scouts | Raid/scavenging boost | 2 |
| Shock Wardens | High-power offense | 3 |
| Sentry Operators | Drone/turret synergy (needs Tech Lab) | 3 |

### 6.2 Cult Threat Units (PvE enemies, later)

| Name | Notes |
|---|---|
| Choir Zealots | Basic cult swarm |
| Hollow Stalkers | Stealth raiders |
| Saint Brutes | Heavy melee tanks |
| Radiant Abominations | Event bosses |

---

## 7. Factions

### 7.1 Warlord Houses (Conquest-style banners)

Each House offers a passive buff when allied and becomes an enemy when opposed.

| House | Theme | Passive Buff |
|---|---|---|
| House Ironveil | Industry, salvage | +% Scrap output |
| House Sunwrought | Power grid, energy | +% Fuel Cells output |
| House Thornmark | Militia, defense | +% Fortification power |
| House Blackhollow | Stealth, raids | +% Tech Parts output |

### 7.2 Cult Factions (RE4-style threat)

Cults are the creeping PvE threat -- corruption, outbreaks, night raids, risk-reward expeditions.

| Cult | Flavor |
|---|---|
| The Radiant Choir | Fanatics worshiping "the glow" |
| The Hollow Rite | Ritual kidnappings, body horror |
| The Lantern Parish | False salvation, deceptive aid |
| The Threshing Saints | Rural horror, chains, bells |

---

## 8. Research Tree

Three branches, three tiers each. Unlocked via the Research tab.

| Branch | Tier I | Tier II | Tier III |
|---|---|---|---|
| **Survival Systems** | Salvage Efficiency I (+5% all output) | Salvage Efficiency II (+10%) | Salvage Efficiency III (+15%) |
| **Warfare Doctrine** | Field Scavenging I (scavengeMult +1) | Field Scavenging II (+2) | Field Scavenging III (+3) |
| **Fortification Engineering** | Reinforced Gate I (+5% gate power) | Reinforced Gate II (+10%) | Reinforced Gate III (+15%) |

Costs use Scrap, Tech Parts, and Fuel Cells. Each tier requires the previous tier in its branch.

---

## 9. Events (Post-MVP)

| Event | Description |
|---|---|
| Cult Night Raid | Defense check; rewards if repelled |
| Warlord Banner War | Pick a House side, earn Sigils |
| Vault Breach Drill | Timer-based build speed buff |
| Relic Expedition | Risk injury, win Relics/Cores |
| Outbreak Zone | Spend Meds to avoid production penalties |
| Scrap Rush | Double Scrap for 24h |
| Convoy Hunt | Fuel sink, high reward run |

---

## 10. Tech Stack

| Layer | Technology | Notes |
|---|---|---|
| Framework | Next.js (App Router) | Single-page app at `/` |
| Language | TypeScript | Strict mode |
| Styling | CSS Modules | No external UI libraries |
| Persistence | localStorage | Versioned save/load with safe fallback |
| Future mobile | Capacitor | Wraps the web app as Android/iOS |
| Future backend | FastAPI (Python) | Accounts, leaderboards, anti-cheat |

---

## 11. Architecture

Separate game logic from UI to keep things portable and testable.

```
src/
  game/
    engine.ts        -- tick loop, resource calculations, upgrade logic
    state.ts         -- TypeScript types, initial state, save/load, versioning
    buildings.ts     -- building definitions (data, not UI)
    research.ts      -- research definitions and buff calculations
  components/
    ResourceBar.tsx
    BuildingCard.tsx
    VaultCoreCard.tsx
    TabBar.tsx
    ...
  app/
    page.tsx         -- single-page entry point
    layout.tsx       -- mobile-first layout shell
    globals.css      -- base styles, CSS variables, safe-area
```

**Key rule:** UI components only render state and dispatch actions. All math lives in `src/game/`.

---

## 12. Mobile-First UI Layout

```
+-------------------------------+
|  RESOURCE BAR (fixed top)     |
|  Scrap | Rations | Fuel | Parts
+-------------------------------+
|                               |
|  VAULT COMMAND CORE CARD      |
|  Level: X    Power: XXXX      |
|  [Active upgrade timer]       |
|                               |
|  [ === SCAVENGE === ]  (big)  |
|                               |
|  BUILDING CARDS (scrollable)  |
|  ┌─────────────────────────┐  |
|  │ Scrap Processor  Lv 3   │  |
|  │ +2.4 scrap/sec          │  |
|  │ Upgrade: 120 scrap ...  │  |
|  │ [UPGRADE]               │  |
|  └─────────────────────────┘  |
|  ...more cards...             |
|                               |
+-------------------------------+
|  TAB BAR (fixed bottom)       |
|  Outpost | Research | Squads  |
|  Wasteland | Events           |
+-------------------------------+
```

### UI Rules

- iPhone-first: 320--430px viewport width
- Fixed top + fixed bottom; only center scrolls
- Safe-area padding: `env(safe-area-inset-*)`
- All tap targets: minimum 44px height
- Post-apocalyptic aesthetic: dark background, gritty panel borders, amber/orange warning accents, readable sans-serif text

---

## 13. MVP Roadmap

### MVP v1 (Single-player, offline)
- Tap SCAVENGE to gain Scrap
- Passive generation for 4 resources
- 6 buildings with escalating costs and output scaling
- Vault Core gating
- Save/load to localStorage
- Mobile-first UI with resource bar, building cards, upgrade buttons

### MVP v2 (The "Conquest feel")
- Single global build slot timers
- Offline progress (8-hour cap)
- Research tree (3 branches x 3 tiers)
- Squads + Power contribution

### MVP v3 (Multiplayer flavor)
- Accounts + cloud saves
- Leaderboards ("Power Rankings", "Raiders Repelled")
- Factions / coalitions / chat
- PvE raids first (cult camps, warlord outposts), then PvP

---

## 14. Naming Conventions (Code)

| Concept | camelCase ID | Display Name |
|---|---|---|
| Keep | `vaultCore` | Vault Command Core |
| Wood/Stone | `scrap` | Scrap |
| Food | `rations` | Rations |
| Power fuel | `fuelCells` | Fuel Cells |
| Iron/Gems | `techParts` | Tech Parts |
| Farm | `scrapProcessor` | Scrap Processor |
| Lumber Mill | `hydroponicsPod` | Hydroponics Pod |
| Mine | `reactorBay` | Reactor Bay |
| Workshop | `techLab` | Tech Lab |
| Wall | `perimeterGate` | Perimeter Gate |

---

## 15. Future Phases (Beyond Phase 6)

After the 6 core phases are complete, the next features planned are:

1. **Banner Hall building** -- unlocks Houses system at Vault Core level 7
2. **House selection UI** -- mobile modal with banners, pick a House for passive buffs
3. **House buffs** -- affect resource output and Power
4. **Cult Threat meter** -- escalating danger that triggers Night Raids
5. **Squads system** -- training, assignment, Power contribution
6. **Wasteland map** -- territory control, resource nodes
7. **Events system** -- timed events with rewards
8. **Capacitor mobile build** -- wrap as Android/iOS app
