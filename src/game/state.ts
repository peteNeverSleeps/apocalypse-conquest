export type ResourceId = 'scrap' | 'rations' | 'fuelCells' | 'techParts';

export type BuildingId =
  | 'vaultCore'
  | 'scrapProcessor'
  | 'hydroponicsPod'
  | 'reactorBay'
  | 'techLab'
  | 'perimeterGate';

export interface BuildingState {
  id: BuildingId;
  level: number;
}

export interface ActiveUpgrade {
  buildingId: BuildingId;
  startTime: number;
  endTime: number;
  durationSec: number;
}

export interface GameState {
  resources: Record<ResourceId, number>;
  buildings: Record<BuildingId, BuildingState>;
  multipliers: {
    outputMult: number;
    scavengeMult: number;
    buildTimeMult: number;
  };
  activeUpgrade: ActiveUpgrade | null;
  power: number;
  lastSavedAt: number;
  schemaVersion: number;
}

const CURRENT_SCHEMA_VERSION = 1;
const STORAGE_KEY = 'apocalypse-conquest-save';

export function getInitialState(): GameState {
  return {
    resources: {
      scrap: 0,
      rations: 0,
      fuelCells: 0,
      techParts: 0,
    },
    buildings: {
      vaultCore: { id: 'vaultCore', level: 1 },
      scrapProcessor: { id: 'scrapProcessor', level: 0 },
      hydroponicsPod: { id: 'hydroponicsPod', level: 0 },
      reactorBay: { id: 'reactorBay', level: 0 },
      techLab: { id: 'techLab', level: 0 },
      perimeterGate: { id: 'perimeterGate', level: 0 },
    },
    multipliers: {
      outputMult: 1.0,
      scavengeMult: 1.0,
      buildTimeMult: 1.0,
    },
    activeUpgrade: null,
    power: 1,
    lastSavedAt: Date.now(),
    schemaVersion: CURRENT_SCHEMA_VERSION,
  };
}

export function saveGame(state: GameState): void {
  try {
    const toSave: GameState = { ...state, lastSavedAt: Date.now() };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
  } catch {
    // localStorage may be full or unavailable
  }
}

export function loadGame(): GameState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;

    const parsed: GameState = JSON.parse(raw);
    if (parsed.schemaVersion !== CURRENT_SCHEMA_VERSION) return null;

    if (!parsed.resources || !parsed.buildings || !parsed.multipliers) return null;

    if (parsed.activeUpgrade === undefined) {
      parsed.activeUpgrade = null;
    }

    if (parsed.activeUpgrade) {
      if (Date.now() >= parsed.activeUpgrade.endTime) {
        const bid = parsed.activeUpgrade.buildingId;
        if (parsed.buildings[bid]) {
          parsed.buildings[bid].level += 1;
          let totalPower = 0;
          for (const id of Object.keys(parsed.buildings) as BuildingId[]) {
            totalPower += parsed.buildings[id].level;
          }
          parsed.power = totalPower;
        }
        parsed.activeUpgrade = null;
      }
    }

    return parsed;
  } catch {
    return null;
  }
}

export function resetGame(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
  window.location.reload();
}
