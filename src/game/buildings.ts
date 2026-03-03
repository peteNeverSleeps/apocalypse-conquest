import { BuildingId, ResourceId } from './state';

export interface BuildingDef {
  id: BuildingId;
  name: string;
  description: string;
  baseCost: Partial<Record<ResourceId, number>>;
  costGrowth: number;
  baseOutputPerSec: Partial<Record<ResourceId, number>>;
  baseBuildTimeSec: number;
  timeGrowth: number;
  requiresVaultCore: number;
}

export const BUILDING_DEFS: Record<BuildingId, BuildingDef> = {
  vaultCore: {
    id: 'vaultCore',
    name: 'Vault Command Core',
    description: 'The heart of your underground outpost. Level-gates all other buildings.',
    baseCost: { scrap: 100, rations: 50, fuelCells: 30, techParts: 20 },
    costGrowth: 1.25,
    baseOutputPerSec: {},
    baseBuildTimeSec: 60,
    timeGrowth: 1.15,
    requiresVaultCore: 0,
  },
  scrapProcessor: {
    id: 'scrapProcessor',
    name: 'Scrap Processor',
    description: 'Breaks down salvage into usable Scrap.',
    baseCost: { scrap: 30, rations: 10 },
    costGrowth: 1.15,
    baseOutputPerSec: { scrap: 1 },
    baseBuildTimeSec: 15,
    timeGrowth: 1.12,
    requiresVaultCore: 1,
  },
  hydroponicsPod: {
    id: 'hydroponicsPod',
    name: 'Hydroponics Pod',
    description: 'Grows food in controlled underground bays.',
    baseCost: { scrap: 25, rations: 15 },
    costGrowth: 1.15,
    baseOutputPerSec: { rations: 1 },
    baseBuildTimeSec: 15,
    timeGrowth: 1.12,
    requiresVaultCore: 1,
  },
  reactorBay: {
    id: 'reactorBay',
    name: 'Reactor Bay',
    description: 'Generates Fuel Cells from salvaged reactor parts.',
    baseCost: { scrap: 40, fuelCells: 10 },
    costGrowth: 1.15,
    baseOutputPerSec: { fuelCells: 0.5 },
    baseBuildTimeSec: 20,
    timeGrowth: 1.12,
    requiresVaultCore: 2,
  },
  techLab: {
    id: 'techLab',
    name: 'Tech Lab',
    description: 'Refines electronics and weapon components.',
    baseCost: { scrap: 50, techParts: 10 },
    costGrowth: 1.18,
    baseOutputPerSec: { techParts: 0.3 },
    baseBuildTimeSec: 25,
    timeGrowth: 1.14,
    requiresVaultCore: 3,
  },
  perimeterGate: {
    id: 'perimeterGate',
    name: 'Perimeter Gate',
    description: 'Fortifies your outpost perimeter. Adds Power.',
    baseCost: { scrap: 60, rations: 20, fuelCells: 15 },
    costGrowth: 1.20,
    baseOutputPerSec: {},
    baseBuildTimeSec: 30,
    timeGrowth: 1.15,
    requiresVaultCore: 4,
  },
};

export const RESOURCE_LABELS: Record<ResourceId, string> = {
  scrap: 'Scrap',
  rations: 'Rations',
  fuelCells: 'Fuel Cells',
  techParts: 'Tech Parts',
};

export const ALL_RESOURCE_IDS: ResourceId[] = [
  'scrap',
  'rations',
  'fuelCells',
  'techParts',
];

export const BUILDING_ORDER: BuildingId[] = [
  'scrapProcessor',
  'hydroponicsPod',
  'reactorBay',
  'techLab',
  'perimeterGate',
];
