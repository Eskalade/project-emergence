import type { EconomyState } from './economy';

export const SAVE_SCHEMA_VERSION = 1;

export interface SaveData {
  schemaVersion: number;
  timestamp: number;
  economy: EconomyState;
}

export const initialSaveData: SaveData = {
  schemaVersion: SAVE_SCHEMA_VERSION,
  timestamp: Date.now(),
  economy: {
    resources: {
      nutrients: 100,
      energy: 50,
      biomass: 10,
      insight: 0,
      population: 5,
    },
    structures: {},
    allocations: {
      growth: 0,
      gathering: 0,
      exploration: 0,
    },
    policies: {},
    upgrades: {},
    events: {},
  },
};

export function validateSaveData(data: unknown): data is SaveData {
  if (typeof data !== 'object' || data === null) return false;

  const saveData = data as SaveData;

  if (saveData.schemaVersion !== SAVE_SCHEMA_VERSION) return false;

  if (!Number.isSafeInteger(saveData.timestamp) || saveData.timestamp <= 0)
    return false;

  if (!validateEconomyState(saveData.economy)) return false;

  return true;
}

function validateEconomyState(data: unknown): data is EconomyState {
  if (typeof data !== 'object' || data === null) return false;

  const economy = data as EconomyState;

  if (typeof economy.resources !== 'object' || economy.resources === null)
    return false;
  const resourceKeys = [
    'nutrients',
    'energy',
    'biomass',
    'insight',
    'population',
  ] as const;
  for (const key of resourceKeys) {
    if (typeof economy.resources[key] !== 'number') return false;
    if (economy.resources[key] < 0) return false;
  }

  if (typeof economy.structures !== 'object' || economy.structures === null)
    return false;
  for (const [id, count] of Object.entries(economy.structures)) {
    if (typeof id !== 'string') return false;
    const numCount = count as number;
    if (!Number.isInteger(numCount) || numCount < 0) return false;
  }

  if (typeof economy.allocations !== 'object' || economy.allocations === null)
    return false;
  const allocationKeys = ['growth', 'gathering', 'exploration'] as const;
  for (const key of allocationKeys) {
    if (typeof economy.allocations[key] !== 'number') return false;
    const numAlloc = economy.allocations[key] as number;
    if (!Number.isInteger(numAlloc) || numAlloc < 0) return false;
  }

  // Policies are optional so earlier saves without the field still migrate.
  if (
    economy.policies !== undefined &&
    (typeof economy.policies !== 'object' || economy.policies === null)
  ) {
    return false;
  }

  // Upgrades and events are new; treat them as optional so existing saves
  // validate, then normalize them to empty maps on load.
  for (const field of ['upgrades', 'events'] as const) {
    if (
      economy[field] !== undefined &&
      (typeof economy[field] !== 'object' || economy[field] === null)
    ) {
      return false;
    }
  }

  return true;
}

export function migrateSaveData(data: unknown): SaveData {
  if (!validateSaveData(data)) {
    throw new Error('Save data is invalid and cannot be migrated');
  }

  // Canonicalize the new optional fields so loaded state always carries them.
  const economy = data.economy;
  return {
    ...data,
    economy: {
      ...economy,
      upgrades: economy.upgrades ?? {},
      events: economy.events ?? {},
    },
  };
}

export function loadSave(json: string): SaveData {
  try {
    const data = JSON.parse(json);
    return migrateSaveData(data);
  } catch (error) {
    throw new Error(`Failed to parse save data: ${error}`);
  }
}

export function saveToString(saveData: SaveData): string {
  return JSON.stringify(saveData);
}

export function loadFromString(json: string): EconomyState {
  const saveData = loadSave(json);
  return saveData.economy;
}

export function createBackup(saveData: SaveData): SaveData {
  return {
    ...saveData,
    timestamp: Date.now(),
    economy: JSON.parse(JSON.stringify(saveData.economy)),
  };
}

export {};
