import {
  newCampaign,
  extendedOrigins,
  originsReady,
  validCampaign,
  type CampaignState,
} from './campaign';
import { validSlot } from './policyModel';
import { validHabitat } from './habitat';
import type { EconomyState } from './economy';

export const SAVE_SCHEMA_VERSION = 2;

export interface SaveData {
  schemaVersion: number;
  timestamp: number;
  economy: EconomyState;
  campaign?: CampaignState;
}
export interface CampaignSaveData extends SaveData {
  schemaVersion: 2;
  campaign: CampaignState;
}

export const initialSaveData: CampaignSaveData = {
  campaign: newCampaign(),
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
  if (typeof data !== 'object' || data === null || Array.isArray(data))
    return false;

  const saveData = data as SaveData;

  if (
    saveData.schemaVersion !== 1 &&
    saveData.schemaVersion !== SAVE_SCHEMA_VERSION
  )
    return false;
  if (saveData.schemaVersion === 1 && saveData.campaign !== undefined)
    return false;
  if (
    saveData.schemaVersion === SAVE_SCHEMA_VERSION &&
    !validCampaign(saveData.campaign)
  )
    return false;

  if (!Number.isSafeInteger(saveData.timestamp) || saveData.timestamp <= 0)
    return false;

  if (!validateEconomyState(saveData.economy)) return false;

  return true;
}

function validateEconomyState(data: unknown): data is EconomyState {
  if (typeof data !== 'object' || data === null || Array.isArray(data))
    return false;

  const economy = data as EconomyState;
  if (
    (economy.learnedPolicy !== undefined &&
      !validSlot(economy.learnedPolicy)) ||
    (economy.previousLearnedPolicy !== undefined &&
      !validSlot(economy.previousLearnedPolicy))
  )
    return false;
  if (economy.habitat?.mode === 'learned' && !economy.learnedPolicy)
    return false;
  if (economy.habitat !== undefined && !validHabitat(economy.habitat))
    return false;
  if (
    economy.simulationSeconds !== undefined &&
    (!Number.isFinite(economy.simulationSeconds) ||
      economy.simulationSeconds < 0 ||
      economy.simulationSeconds > Number.MAX_SAFE_INTEGER)
  )
    return false;
  if (
    economy.history !== undefined &&
    (!Array.isArray(economy.history) ||
      economy.history.length > 60 ||
      economy.history.some(
        (entry) =>
          !entry ||
          typeof entry.message !== 'string' ||
          entry.message.length > 500 ||
          ![
            'milestone',
            'construction',
            'policy',
            'upgrade',
            'habitat',
          ].includes(entry.kind) ||
          (entry.time !== null &&
            (!Number.isFinite(entry.time) || entry.time < 0)),
      ))
  )
    return false;

  if (
    economy.remainderMs !== undefined &&
    (!Number.isInteger(economy.remainderMs) ||
      economy.remainderMs < 0 ||
      economy.remainderMs >= 250)
  )
    return false;

  if (
    typeof economy.resources !== 'object' ||
    economy.resources === null ||
    Array.isArray(economy.resources)
  )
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
    if (
      !Number.isFinite(economy.resources[key]) ||
      economy.resources[key] > Number.MAX_SAFE_INTEGER ||
      economy.resources[key] < 0
    )
      return false;
  }

  if (
    typeof economy.structures !== 'object' ||
    economy.structures === null ||
    Array.isArray(economy.structures)
  )
    return false;
  for (const [id, count] of Object.entries(economy.structures)) {
    if (typeof id !== 'string') return false;
    const numCount = count as number;
    if (!Number.isSafeInteger(numCount) || numCount < 0) return false;
  }

  if (
    typeof economy.allocations !== 'object' ||
    economy.allocations === null ||
    Array.isArray(economy.allocations)
  )
    return false;
  const allocationKeys = ['growth', 'gathering', 'exploration'] as const;
  for (const key of allocationKeys) {
    if (typeof economy.allocations[key] !== 'number') return false;
    const numAlloc = economy.allocations[key] as number;
    if (!Number.isSafeInteger(numAlloc) || numAlloc < 0) return false;
  }

  if (
    allocationKeys.reduce((sum, key) => sum + economy.allocations[key], 0) +
      (economy.habitat?.team ?? 0) >
    Math.floor(economy.resources.population)
  )
    return false;
  for (const field of ['policies', 'upgrades', 'events'] as const) {
    const map = economy[field];
    if (
      map !== undefined &&
      (typeof map !== 'object' ||
        map === null ||
        Array.isArray(map) ||
        Object.values(map).some((value) => typeof value !== 'boolean'))
    )
      return false;
  }

  return true;
}

export function migrateSaveData(data: unknown): CampaignSaveData {
  if (!validateSaveData(data)) {
    throw new Error('Save data is invalid and cannot be migrated');
  }

  // Canonicalize the new optional fields so loaded state always carries them.
  const economy = data.economy;
  return {
    ...data,
    schemaVersion: SAVE_SCHEMA_VERSION,
    campaign:
      data.schemaVersion === 1
        ? newCampaign(true)
        : data.campaign!.originRoute === 'standard' &&
            (data.campaign!.originsVersion === undefined ||
              extendedOrigins(economy))
          ? { ...structuredClone(data.campaign!), originRoute: 'legacy' }
          : structuredClone(data.campaign!),
    economy: {
      ...economy,
      history: economy.history ?? [],
      simulationSeconds: economy.simulationSeconds ?? 0,
      policies: economy.policies ?? {},
      upgrades: economy.upgrades ?? {},
      events: economy.events ?? {},
    },
  };
}

export function loadSave(json: string): CampaignSaveData {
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

export function createBackup(saveData: SaveData): CampaignSaveData {
  return {
    ...structuredClone(migrateSaveData({ ...saveData, timestamp: Date.now() })),
    economy: structuredClone(saveData.economy),
  };
}

export function createCampaignSave(
  economy: EconomyState,
  campaign = newCampaign(),
  timestamp = Date.now(),
): CampaignSaveData {
  return {
    schemaVersion: SAVE_SCHEMA_VERSION,
    timestamp,
    economy,
    campaign: {
      ...campaign,
      originsComplete:
        campaign.originsComplete ||
        (campaign.originRoute === 'standard' &&
          originsReady(campaign, economy)),
    },
  };
}
