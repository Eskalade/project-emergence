import { describe, expect, it } from 'vitest';
import { initialEconomyState } from '../engine/economy';
import { createCampaignSave, loadSave } from '../engine/save';
import { GAME_KEY, PREFS_KEY, PRE_RESET_KEY, resetGame } from './gameStorage';

function fixture() {
  const data = new Map([
    [GAME_KEY, 'old save'],
    [PRE_RESET_KEY, 'older reset'],
    [`${GAME_KEY}/backup`, 'old backup'],
    [PREFS_KEY, 'old preferences'],
    ['emergence/rehearsal/v1', 'v1'],
    ['emergence/rehearsal/v2', 'v2'],
    ['emergence/rehearsal/v3', 'v3'],
    ['other-app', 'untouched'],
  ]);
  return {
    data,
    storage: {
      getItem: (key: string) => data.get(key) ?? null,
      setItem: (key: string, value: string) => {
        data.set(key, value);
      },
      removeItem: (key: string) => {
        data.delete(key);
      },
    },
  };
}
const current = createCampaignSave({
  ...initialEconomyState,
  structures: { membrane: 2 },
});

describe('confirmed browser reset storage', () => {
  it('archives the live colony, resets only owned data and creates a loadable fresh save', () => {
    const { data, storage } = fixture();
    const fresh = resetGame(storage, current);
    expect(loadSave(data.get(PRE_RESET_KEY)!).economy.structures).toEqual({
      membrane: 2,
    });
    expect(loadSave(data.get(GAME_KEY)!).economy.structures).toEqual({});
    expect(fresh.economy).toEqual(initialEconomyState);
    expect(fresh.economy).not.toBe(initialEconomyState);
    expect([...data.keys()].sort()).toEqual(
      [GAME_KEY, PRE_RESET_KEY, 'other-app'].sort(),
    );
    expect(data.get('other-app')).toBe('untouched');
  });
  it('retains the previous save and safety copy when the fresh save write fails', () => {
    const { data, storage } = fixture();
    const before = new Map(data);
    const set = storage.setItem;
    storage.setItem = (key, value) => {
      if (key === GAME_KEY) throw Error('quota');
      set(key, value);
    };
    expect(() => resetGame(storage, current)).toThrow('Reset failed');
    expect(data).toEqual(before);
  });
  it('rolls back completed writes and removals if cleanup fails partway', () => {
    const { data, storage } = fixture();
    const before = new Map(data);
    const remove = storage.removeItem;
    storage.removeItem = (key) => {
      if (key === 'emergence/rehearsal/v2') throw Error('denied');
      remove(key);
    };
    expect(() => resetGame(storage, current)).toThrow('Reset failed');
    expect(data).toEqual(before);
  });
});
