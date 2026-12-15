import { initialEconomyState, type EconomyState } from '../engine/economy';
import { SAVE_SCHEMA_VERSION, saveToString } from '../engine/save';

export const GAME_KEY = 'emergence/economy/v1';
export const PREFS_KEY = 'emergence/economy/prefs/v1';
export const PRE_RESET_KEY = `${GAME_KEY}/before-reset`;
const RESET_KEYS = [
  PRE_RESET_KEY,
  GAME_KEY,
  `${GAME_KEY}/backup`,
  PREFS_KEY,
  'emergence/rehearsal/v1',
  'emergence/rehearsal/v2',
  'emergence/rehearsal/v3',
];
type SaveStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

// Only game-owned keys are touched. Preserve the live colony, not a potentially
// older autosave; restore every completed operation if storage rejects a write.
export function resetGame(storage: SaveStorage, current: EconomyState) {
  const fresh = structuredClone(initialEconomyState);
  const encode = (economy: EconomyState) =>
    saveToString({
      schemaVersion: SAVE_SCHEMA_VERSION,
      timestamp: Date.now(),
      economy,
    });
  const previous = new Map(
    RESET_KEYS.map((key) => [key, storage.getItem(key)]),
  );
  const changed: string[] = [];
  try {
    storage.setItem(PRE_RESET_KEY, encode(current));
    changed.push(PRE_RESET_KEY);
    storage.setItem(GAME_KEY, encode(fresh));
    changed.push(GAME_KEY);
    for (const key of RESET_KEYS.slice(2)) {
      storage.removeItem(key);
      changed.push(key);
    }
  } catch {
    let restored = true;
    for (const key of changed.reverse()) {
      try {
        const value = previous.get(key);
        if (value == null) storage.removeItem(key);
        else storage.setItem(key, value);
      } catch {
        restored = false;
      }
    }
    throw new Error(
      restored
        ? 'Reset failed because browser storage is unavailable. Your colony is still open; export it before closing.'
        : 'Reset failed and browser storage could not be restored. Your colony is still open; export it before closing.',
    );
  }
  return fresh;
}
