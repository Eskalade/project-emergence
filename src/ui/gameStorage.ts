import { initialEconomyState } from '../engine/economy';
import {
  createCampaignSave,
  loadSave,
  saveToString,
  type CampaignSaveData,
} from '../engine/save';

// Keep the existing key/lock identity so old tabs cannot write concurrently.
export const GAME_KEY = 'emergence/economy/v1';
export const PREFS_KEY = 'emergence/economy/prefs/v1';
export const PRE_RESET_KEY = `${GAME_KEY}/before-reset`;
export const ORIGINAL_KEY = `${GAME_KEY}/schema-1-original`;
type SaveStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
type Change = [string, string | null];

function transaction(storage: SaveStorage, changes: Change[]) {
  const before = new Map(changes.map(([key]) => [key, storage.getItem(key)]));
  const changed: string[] = [];
  try {
    for (const [key, value] of changes) {
      if (value === null) storage.removeItem(key);
      else storage.setItem(key, value);
      changed.push(key);
    }
  } catch {
    let restored = true;
    for (const key of changed.reverse()) {
      // If rollback itself fails, keep the newest recovery copies. Replacing
      // the pre-reset snapshot with an older one could otherwise strand the
      // live campaign if the primary could not be restored.
      if (!restored && (key === PRE_RESET_KEY || key.startsWith(ORIGINAL_KEY)))
        continue;
      try {
        const value = before.get(key);
        if (value == null) storage.removeItem(key);
        else storage.setItem(key, value);
      } catch {
        restored = false;
      }
    }
    throw new Error(
      restored
        ? 'Browser storage could not be updated. Your open progress is kept; export it before closing.'
        : 'Browser storage could not be restored. Your open progress is kept; export it before closing.',
    );
  }
}

function legacyArchives(
  storage: SaveStorage,
  raws: (string | null)[],
): Change[] {
  const changes: Change[] = [];
  for (const raw of new Set(raws)) {
    if (!raw || JSON.parse(raw).schemaVersion !== 1) continue;
    let key = ORIGINAL_KEY,
      suffix = 1;
    while (true) {
      const previous =
        changes.find(([k]) => k === key)?.[1] ?? storage.getItem(key);
      if (previous === raw) break;
      if (previous === null) {
        changes.push([key, raw]);
        break;
      }
      key = `${ORIGINAL_KEY}/${++suffix}`;
    }
  }
  return changes;
}

// Validate before the first write. Archives are never rotated out by autosave
// or reset; separate originals with different contents get separate slots.
export function persistGame(
  storage: SaveStorage,
  next: CampaignSaveData,
  options: {
    backupRaw?: string | null;
    sourceRaw?: string;
    rejectedRaw?: string;
  } = {},
) {
  const encoded = saveToString(next);
  loadSave(encoded);
  const raw = storage.getItem(GAME_KEY);
  if (raw && options.rejectedRaw === undefined) loadSave(raw);
  const source = options.sourceRaw ?? null;
  if (source) loadSave(source);
  const backup = options.backupRaw === undefined ? raw : options.backupRaw;
  if (backup) loadSave(backup);
  const changes = legacyArchives(storage, [
    options.rejectedRaw === undefined ? raw : null,
    source,
    backup,
  ]);
  if (options.rejectedRaw !== undefined) {
    let key = `${GAME_KEY}/rejected/${next.timestamp}`;
    while (storage.getItem(key) !== null) key += '-copy';
    changes.push([key, options.rejectedRaw]);
  }
  if (backup !== null) changes.push([`${GAME_KEY}/backup`, backup]);
  changes.push([GAME_KEY, encoded]);
  transaction(storage, changes);
}
export function importGame(
  storage: SaveStorage,
  raw: string,
  current: CampaignSaveData,
) {
  const next = loadSave(raw);
  persistGame(storage, next, {
    backupRaw: saveToString(current),
    sourceRaw: raw,
  });
  return next;
}
export function recoverGame(storage: SaveStorage) {
  const raw = storage.getItem(`${GAME_KEY}/backup`);
  if (!raw) throw new Error('No backup');
  const next = loadSave(raw);
  persistGame(storage, next, {
    backupRaw: null,
    sourceRaw: raw,
    rejectedRaw: storage.getItem(GAME_KEY) ?? '',
  });
  return next;
}
export function resetGame(storage: SaveStorage, current: CampaignSaveData) {
  const fresh = createCampaignSave(structuredClone(initialEconomyState));
  const encoded = saveToString(fresh),
    previous = saveToString(current);
  loadSave(encoded);
  loadSave(previous);
  const raw = storage.getItem(GAME_KEY);
  // A reset is only available for an open, valid game. Keep any existing raw
  // migration originals, even if this explicit reset clears current progress.
  const archives =
    raw &&
    (() => {
      try {
        return JSON.parse(raw).schemaVersion === 1;
      } catch {
        return false;
      }
    })()
      ? legacyArchives(storage, [raw])
      : [];
  try {
    transaction(storage, [
      ...archives,
      [PRE_RESET_KEY, previous],
      [GAME_KEY, encoded],
      ...[
        `${GAME_KEY}/backup`,
        PREFS_KEY,
        'emergence/rehearsal/v1',
        'emergence/rehearsal/v2',
        'emergence/rehearsal/v3',
      ].map((key): Change => [key, null]),
    ]);
  } catch (error) {
    throw new Error(
      `Reset failed. ${error instanceof Error ? error.message : 'Export your open progress before closing.'}`,
    );
  }
  return fresh;
}
