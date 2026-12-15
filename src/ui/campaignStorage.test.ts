import { describe, expect, it } from 'vitest';
import { initialEconomyState } from '../engine/economy';
import { enterHuman, newCampaign } from '../engine/campaign';
import { createCampaignSave, loadSave, saveToString } from '../engine/save';
import {
  GAME_KEY,
  ORIGINAL_KEY,
  PRE_RESET_KEY,
  importGame,
  persistGame,
  recoverGame,
  resetGame,
} from './gameStorage';
function fixture() {
  const old = JSON.stringify({
    schemaVersion: 1,
    timestamp: 1,
    economy: structuredClone(initialEconomyState),
  });
  const data = new Map([
    [GAME_KEY, old],
    ['emergence/rehearsal/v1', 'v1'],
    ['emergence/rehearsal/v2', 'v2'],
    ['emergence/rehearsal/v3', 'v3'],
  ]);
  const storage = {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => {
      data.set(key, value);
    },
    removeItem: (key: string) => {
      data.delete(key);
    },
  };
  return { old, data, storage };
}
describe('campaign storage boundaries', () => {
  it('archives original bytes before first migration and never rotates them with autosave or reset', () => {
    const { old, data, storage } = fixture();
    const loaded = loadSave(old);
    persistGame(storage, loaded);
    expect(data.get(ORIGINAL_KEY)).toBe(old);
    expect(data.get(`${GAME_KEY}/backup`)).toBe(old);
    loaded.economy.resources.insight = 8;
    persistGame(storage, loaded);
    expect(data.get(ORIGINAL_KEY)).toBe(old);
    const camp = createCampaignSave(
      loaded.economy,
      enterHuman(loaded.campaign, loaded.economy),
    );
    camp.campaign.human!.resources.food = 23;
    persistGame(storage, camp);
    const fresh = resetGame(storage, camp);
    expect(loadSave(data.get(PRE_RESET_KEY)!)).toEqual(camp);
    expect(fresh.campaign.human).toBeNull();
    expect(fresh.campaign.originRoute).toBe('standard');
    expect(data.get(ORIGINAL_KEY)).toBe(old);
    expect(storage.getItem('emergence/rehearsal/v3')).toBeNull();
  });
  it('rolls back archives, backup and primary if the migration commit fails', () => {
    const { old, data, storage } = fixture();
    const before = new Map(data),
      set = storage.setItem;
    storage.setItem = (key, value) => {
      if (key === GAME_KEY) throw Error('quota');
      set(key, value);
    };
    expect(() => persistGame(storage, loadSave(old))).toThrow();
    expect(data).toEqual(before);
  });
  it('refuses migration when the original cannot be archived', () => {
    const { old, data, storage } = fixture();
    const before = new Map(data),
      set = storage.setItem;
    storage.setItem = (key, value) => {
      if (key === ORIGINAL_KEY) throw Error('quota');
      set(key, value);
    };
    expect(() => persistGame(storage, loadSave(old))).toThrow();
    expect(data).toEqual(before);
  });
  it('imports old/new files with full-current-campaign backup and preserves distinct originals', () => {
    const { old, data, storage } = fixture();
    const current = createCampaignSave(
      structuredClone(initialEconomyState),
      enterHuman(newCampaign(true), initialEconomyState),
    );
    persistGame(storage, current);
    const other = JSON.parse(old);
    other.economy.resources.insight = 52;
    const raw = JSON.stringify(other);
    const loaded = importGame(storage, raw, current);
    expect(loadSave(data.get(`${GAME_KEY}/backup`)!)).toEqual(
      loadSave(saveToString(current)),
    );
    expect(data.get(ORIGINAL_KEY)).toBe(old);
    expect(data.get(`${ORIGINAL_KEY}/2`)).toBe(raw);
    expect(loaded.campaign.originRoute).toBe('legacy');
    expect(loaded.economy.resources.insight).toBe(52);
    expect(storage.getItem('emergence/rehearsal/v3')).toBe('v3');
    const before = new Map(data);
    expect(() =>
      importGame(
        storage,
        JSON.stringify({ ...current, schemaVersion: 99 }),
        loaded,
      ),
    ).toThrow();
    expect(data).toEqual(before);
    expect(
      importGame(storage, saveToString(current), loaded).campaign.human,
    ).toEqual(current.campaign.human);
  });
  it('recovers both chapters, archives corrupt primary and leaves everything intact on recovery failure', () => {
    const { data, storage } = fixture();
    const current = createCampaignSave(
      structuredClone(initialEconomyState),
      enterHuman(newCampaign(true), initialEconomyState),
    );
    data.set(`${GAME_KEY}/backup`, saveToString(current));
    data.set(GAME_KEY, '{damaged');
    const before = new Map(data),
      set = storage.setItem;
    storage.setItem = (key, value) => {
      if (key === GAME_KEY) throw Error('quota');
      set(key, value);
    };
    expect(() => recoverGame(storage)).toThrow();
    expect(data).toEqual(before);
    storage.setItem = set;
    const restored = recoverGame(storage);
    expect(restored).toEqual(loadSave(saveToString(current)));
    expect([...data.values()]).toContain('{damaged');
    expect(data.get(`${GAME_KEY}/backup`)).toBe(saveToString(current));
  });
  it('retains the newest pre-reset campaign if both cleanup and primary rollback fail', () => {
    const { old, data, storage } = fixture();
    const current = loadSave(old);
    current.campaign = enterHuman(current.campaign, current.economy);
    current.campaign.human!.resources.food = 17;
    persistGame(storage, current);
    data.set(PRE_RESET_KEY, 'older reset snapshot');
    const set = storage.setItem,
      remove = storage.removeItem;
    let primaryWrites = 0;
    storage.setItem = (key, value) => {
      if (key === GAME_KEY && ++primaryWrites > 1)
        throw Error('rollback denied');
      set(key, value);
    };
    storage.removeItem = (key) => {
      if (key === 'emergence/rehearsal/v2') throw Error('cleanup denied');
      remove(key);
    };
    expect(() => resetGame(storage, current)).toThrow('could not be restored');
    expect(
      loadSave(data.get(PRE_RESET_KEY)!).campaign.human!.resources.food,
    ).toBe(17);
    expect(data.get(ORIGINAL_KEY)).toBe(old);
  });
});
