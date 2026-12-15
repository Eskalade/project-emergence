import { describe, expect, it } from 'vitest';
import {
  validateSaveData,
  migrateSaveData,
  loadSave,
  saveToString,
  initialSaveData,
  createBackup,
  SAVE_SCHEMA_VERSION,
} from './save';

describe('save system', () => {
  it('validates correct save data', () => {
    expect(validateSaveData(initialSaveData)).toBe(true);
  });

  it('rejects missing schema version', () => {
    expect(validateSaveData({})).toBe(false);
  });

  it('rejects wrong schema version', () => {
    expect(
      validateSaveData({
        ...initialSaveData,
        schemaVersion: 999,
      }),
    ).toBe(false);
  });

  it('rejects invalid timestamp', () => {
    expect(
      validateSaveData({
        ...initialSaveData,
        timestamp: -1,
      }),
    ).toBe(false);

    expect(
      validateSaveData({
        ...initialSaveData,
        timestamp: 0,
      }),
    ).toBe(false);

    expect(
      validateSaveData({
        ...initialSaveData,
        timestamp: 0.5,
      }),
    ).toBe(false);
  });

  it('rejects negative resource values', () => {
    expect(
      validateSaveData({
        ...initialSaveData,
        economy: {
          ...initialSaveData.economy,
          resources: { ...initialSaveData.economy.resources, nutrients: -1 },
        },
      }),
    ).toBe(false);
  });

  it('accepts valid structure counts', () => {
    const saveData = {
      ...initialSaveData,
      economy: {
        ...initialSaveData.economy,
        structures: { membrane: 3, ribosome: 5 },
      },
    };
    expect(validateSaveData(saveData)).toBe(true);
  });

  it('rejects negative structure counts', () => {
    const saveData = {
      ...initialSaveData,
      economy: {
        ...initialSaveData.economy,
        structures: { membrane: -1 },
      },
    };
    expect(validateSaveData(saveData)).toBe(false);
  });

  it('rejects fractional structure counts', () => {
    const saveData = {
      ...initialSaveData,
      economy: {
        ...initialSaveData.economy,
        structures: { membrane: 1.5 },
      },
    };
    expect(validateSaveData(saveData)).toBe(false);
  });

  it('accepts zero allocation counts', () => {
    const saveData = {
      ...initialSaveData,
      economy: {
        ...initialSaveData.economy,
        allocations: { growth: 0, gathering: 0, exploration: 0 },
      },
    };
    expect(validateSaveData(saveData)).toBe(true);
  });

  it('rejects negative allocation counts', () => {
    const saveData = {
      ...initialSaveData,
      economy: {
        ...initialSaveData.economy,
        allocations: { growth: -1, gathering: 0, exploration: 0 },
      },
    };
    expect(validateSaveData(saveData)).toBe(false);
  });

  it('rejects non-integer allocation counts', () => {
    const saveData = {
      ...initialSaveData,
      economy: {
        ...initialSaveData.economy,
        allocations: { growth: 1.5, gathering: 0, exploration: 0 },
      },
    };
    expect(validateSaveData(saveData)).toBe(false);
  });

  it('migrates valid data without changes', () => {
    const result = migrateSaveData(initialSaveData);
    expect(result.schemaVersion).toBe(SAVE_SCHEMA_VERSION);
    expect(result.economy.resources.nutrients).toBe(100);
  });

  it('throws on invalid data during migration', () => {
    expect(() => migrateSaveData({})).toThrow('Save data is invalid');
  });

  it('parses valid JSON save', () => {
    const json = saveToString(initialSaveData);
    const result = loadSave(json);
    expect(result.schemaVersion).toBe(SAVE_SCHEMA_VERSION);
  });

  it('throws on invalid JSON', () => {
    expect(() => loadSave('{invalid json}')).toThrow();
  });

  it('creates a backup with updated timestamp', () => {
    const backup = createBackup(initialSaveData);
    expect(backup.timestamp).toBeGreaterThan(initialSaveData.timestamp);
    expect(backup.economy).toEqual(initialSaveData.economy);
  });

  it('creates a deep copy in backup', () => {
    const backup = createBackup(initialSaveData);
    backup.economy.resources.nutrients = 999;

    expect(initialSaveData.economy.resources.nutrients).toBe(100);
    expect(backup.economy.resources.nutrients).toBe(999);
  });

  it('accepts saves carrying upgrades and events', () => {
    const saveData = {
      ...initialSaveData,
      economy: {
        ...initialSaveData.economy,
        upgrades: { efficient_membranes_up1: true },
        events: { first_energy: true },
      },
    };
    expect(validateSaveData(saveData)).toBe(true);
  });

  it('rejects non-object upgrades or events', () => {
    expect(
      validateSaveData({
        ...initialSaveData,
        economy: { ...initialSaveData.economy, upgrades: 'nope' },
      }),
    ).toBe(false);
  });

  it('defaults upgrades and events on migration', () => {
    // A pre-upgrade save without the fields still migrates cleanly.
    const legacy = {
      schemaVersion: SAVE_SCHEMA_VERSION,
      timestamp: 1234,
      economy: initialSaveData.economy,
    };
    const result = migrateSaveData(legacy);
    expect(result.economy.upgrades).toEqual({});
    expect(result.economy.events).toEqual({});
  });

  it('keeps existing upgrades and events through migration', () => {
    const saveData = {
      ...initialSaveData,
      economy: {
        ...initialSaveData.economy,
        upgrades: { curiosity_up1: true },
        events: { population_10: true },
      },
    };
    const result = migrateSaveData(saveData);
    expect(result.economy.upgrades).toEqual({ curiosity_up1: true });
    expect(result.economy.events).toEqual({ population_10: true });
  });
});

describe('save boundary regressions', () => {
  it('normalizes every missing legacy policy map', () => {
    const raw = JSON.parse(JSON.stringify(initialSaveData));
    delete raw.economy.policies;
    delete raw.economy.upgrades;
    delete raw.economy.events;
    expect(loadSave(JSON.stringify(raw)).economy).toMatchObject({
      policies: {},
      upgrades: {},
      events: {},
    });
  });

  it('rejects nonfinite stocks, excess assignments and malformed maps', () => {
    for (const value of [Infinity, NaN, Number.MAX_VALUE]) {
      const raw = structuredClone(initialSaveData);
      raw.economy.resources.nutrients = value;
      expect(validateSaveData(raw)).toBe(false);
    }
    const raw = structuredClone(initialSaveData);
    raw.economy.allocations.gathering = 1000;
    expect(validateSaveData(raw)).toBe(false);
    raw.economy.allocations.gathering = 0;
    raw.economy.policies = { efficient_membranes: 'yes' } as never;
    expect(validateSaveData(raw)).toBe(false);
    raw.economy.policies = [] as never;
    expect(validateSaveData(raw)).toBe(false);
  });
});

describe('activity history persistence', () => {
  it('preserves recorded chronology and leaves legacy chronology unknown', () => {
    const raw = structuredClone(initialSaveData);
    raw.economy.history = [
      { message: 'Built a membrane.', kind: 'construction', time: 12 },
    ];
    raw.economy.simulationSeconds = 12;
    expect(loadSave(saveToString(raw)).economy.history).toEqual(
      raw.economy.history,
    );
    delete raw.economy.history;
    raw.economy.events = { first_energy: true };
    expect(loadSave(saveToString(raw)).economy.history).toEqual([]);
  });
  it('rejects malformed history instead of replacing the current colony', () => {
    const raw = structuredClone(initialSaveData);
    raw.economy.history = [
      { message: 'bad', kind: 'construction', time: Infinity },
    ];
    expect(validateSaveData(raw)).toBe(false);
  });
});
