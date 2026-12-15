import { it, expect } from 'vitest';
import { createCampaignSave, loadSave, saveToString } from '../engine/save';
import { initialEconomyState } from '../engine/economy';
import {
  ORIGINAL_KEY,
  PRE_S2_KEY,
  GAME_KEY,
  persistGame,
  resetGame,
} from './gameStorage';
it('preserves pre-S2 schema2 originals once, leaves schema1 originals intact and never archives each new autosave', () => {
  const old = createCampaignSave(structuredClone(initialEconomyState));
  delete old.campaign.originsVersion;
  delete old.campaign.originsResting;
  const raw = saveToString(old);
  const data = new Map([
    [GAME_KEY, raw],
    [ORIGINAL_KEY, 'protected old format'],
  ]);
  const storage = {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => {
      data.set(k, v);
    },
    removeItem: (k: string) => {
      data.delete(k);
    },
  };
  const migrated = loadSave(raw);
  expect(migrated.campaign.originRoute).toBe('legacy');
  persistGame(storage, migrated);
  expect(data.get(PRE_S2_KEY)).toBe(raw);
  for (let i = 0; i < 3; i++)
    persistGame(storage, { ...migrated, timestamp: 100 + i });
  expect([...data.keys()].filter((k) => k.startsWith(PRE_S2_KEY))).toHaveLength(
    1,
  );
  expect(data.get(ORIGINAL_KEY)).toBe('protected old format');
  expect(resetGame(storage, migrated).campaign.originsVersion).toBe(1);
  expect(data.get(PRE_S2_KEY)).toBe(raw);
});
it('retains advanced work created by older cached clients even with a new origin marker', () => {
  const save = createCampaignSave({
    ...structuredClone(initialEconomyState),
    structures: { villus: 1 },
  });
  const loaded = loadSave(saveToString(save));
  expect(loaded.campaign.originRoute).toBe('legacy');
  expect(loaded.economy.structures.villus).toBe(1);
  const unknown = structuredClone(save);
  unknown.campaign.originsVersion = 2 as 1;
  expect(() => loadSave(saveToString(unknown))).toThrow();
});

it('does not overwrite an older campaign when its protected pre-S2 archive cannot be stored', () => {
  const old = createCampaignSave(structuredClone(initialEconomyState));
  delete old.campaign.originsVersion;
  const raw = saveToString(old),
    data = new Map([[GAME_KEY, raw]]);
  const storage = {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => {
      if (k === PRE_S2_KEY) throw Error('quota');
      data.set(k, v);
    },
    removeItem: (k: string) => {
      data.delete(k);
    },
  };
  expect(() => persistGame(storage, loadSave(raw))).toThrow();
  expect(data).toEqual(new Map([[GAME_KEY, raw]]));
});
