import { GameState, ResourceId, BuildingId, ActiveUpgrade } from './state';
import { BuildingDef, BUILDING_DEFS, ALL_RESOURCE_IDS, RESOURCE_LABELS } from './buildings';

export interface UpgradeCheck {
  allowed: boolean;
  reason?: string;
}

export function canUpgrade(
  state: GameState,
  buildingId: BuildingId
): UpgradeCheck {
  if (state.activeUpgrade !== null) {
    return { allowed: false, reason: 'Upgrade in progress' };
  }

  const def = BUILDING_DEFS[buildingId];
  const building = state.buildings[buildingId];
  const nextLevel = building.level + 1;

  if (buildingId !== 'vaultCore') {
    const vaultCoreLevel = state.buildings.vaultCore.level;

    if (nextLevel > vaultCoreLevel) {
      return {
        allowed: false,
        reason: `Requires Vault Command Core level ${nextLevel}`,
      };
    }

    if (vaultCoreLevel < def.requiresVaultCore) {
      return {
        allowed: false,
        reason: `Requires Vault Command Core level ${def.requiresVaultCore}`,
      };
    }
  }

  const cost = getUpgradeCost(def, building.level);
  for (const key of ALL_RESOURCE_IDS) {
    const needed = cost[key];
    if (needed !== undefined && needed > 0 && state.resources[key] < needed) {
      return {
        allowed: false,
        reason: `Not enough ${RESOURCE_LABELS[key]}`,
      };
    }
  }

  return { allowed: true };
}

export function getUpgradeCost(
  def: BuildingDef,
  currentLevel: number
): Partial<Record<ResourceId, number>> {
  const cost: Partial<Record<ResourceId, number>> = {};
  for (const key of ALL_RESOURCE_IDS) {
    const base = def.baseCost[key];
    if (base !== undefined && base > 0) {
      cost[key] = Math.floor(base * Math.pow(def.costGrowth, currentLevel));
    }
  }
  return cost;
}

export function getOutputPerSec(
  def: BuildingDef,
  currentLevel: number,
  outputMult: number
): Partial<Record<ResourceId, number>> {
  const output: Partial<Record<ResourceId, number>> = {};
  for (const key of ALL_RESOURCE_IDS) {
    const base = def.baseOutputPerSec[key];
    if (base !== undefined && base > 0) {
      output[key] = base * currentLevel * outputMult;
    }
  }
  return output;
}

export function canAfford(
  resources: Record<ResourceId, number>,
  cost: Partial<Record<ResourceId, number>>
): boolean {
  for (const key of ALL_RESOURCE_IDS) {
    const needed = cost[key];
    if (needed !== undefined && needed > 0 && resources[key] < needed) {
      return false;
    }
  }
  return true;
}

export function subtractResources(
  resources: Record<ResourceId, number>,
  cost: Partial<Record<ResourceId, number>>
): Record<ResourceId, number> {
  const result = { ...resources };
  for (const key of ALL_RESOURCE_IDS) {
    const needed = cost[key];
    if (needed !== undefined && needed > 0) {
      result[key] = Math.max(0, result[key] - needed);
    }
  }
  return result;
}

export function computePower(
  buildings: Record<BuildingId, { level: number }>
): number {
  let total = 0;
  for (const id of Object.keys(buildings) as BuildingId[]) {
    total += buildings[id].level;
  }
  return total;
}

export function tickResources(state: GameState): Record<ResourceId, number> {
  const resources = { ...state.resources };

  for (const id of Object.keys(state.buildings) as BuildingId[]) {
    const building = state.buildings[id];
    if (building.level === 0) continue;

    const def = BUILDING_DEFS[id];
    const output = getOutputPerSec(def, building.level, state.multipliers.outputMult);

    for (const key of ALL_RESOURCE_IDS) {
      const amount = output[key];
      if (amount !== undefined && amount > 0) {
        resources[key] += amount;
      }
    }
  }

  return resources;
}

export function isVaultCoreLocked(
  buildingId: BuildingId,
  vaultCoreLevel: number
): boolean {
  const def = BUILDING_DEFS[buildingId];
  return vaultCoreLevel < def.requiresVaultCore;
}

export function getBuildDuration(
  def: BuildingDef,
  currentLevel: number,
  buildTimeMult: number
): number {
  return def.baseBuildTimeSec * Math.pow(def.timeGrowth, currentLevel) * buildTimeMult;
}

export function formatCountdown(remainingMs: number): string {
  const totalSec = Math.max(0, Math.ceil(remainingMs / 1000));
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  return `${min.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`;
}

export function startUpgrade(
  state: GameState,
  buildingId: BuildingId
): GameState | null {
  const check = canUpgrade(state, buildingId);
  if (!check.allowed) return null;

  const def = BUILDING_DEFS[buildingId];
  const building = state.buildings[buildingId];
  const cost = getUpgradeCost(def, building.level);
  const newResources = subtractResources(state.resources, cost);
  const durationSec = getBuildDuration(def, building.level, state.multipliers.buildTimeMult);
  const now = Date.now();

  const activeUpgrade: ActiveUpgrade = {
    buildingId,
    startTime: now,
    endTime: now + durationSec * 1000,
    durationSec,
  };

  return {
    ...state,
    resources: newResources,
    activeUpgrade,
  };
}

export function checkUpgradeCompletion(state: GameState): GameState {
  if (!state.activeUpgrade) return state;
  if (Date.now() < state.activeUpgrade.endTime) return state;

  const bid = state.activeUpgrade.buildingId;
  const building = state.buildings[bid];
  const newBuildings = {
    ...state.buildings,
    [bid]: { ...building, level: building.level + 1 },
  };
  const newPower = computePower(newBuildings);

  return {
    ...state,
    buildings: newBuildings,
    power: newPower,
    activeUpgrade: null,
  };
}
