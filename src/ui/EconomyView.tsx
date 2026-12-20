import { settlementStage } from './settlementLayout';
import { FloatingInspector } from './FloatingInspector';
import { SettlementView } from './SettlementView';
import { advanceCamp } from '../engine/settlement';
import type { HumanCamp } from '../engine/campaign';
import {
  shortOrigins,
  originNames,
  campaignPurchase,
  advanceChapter,
  gatherOrigins,
} from '../engine/origins';
import { OriginsView } from './OriginsView';
import { StructureButton } from './StructureButton';
import {
  enterHuman,
  originsReady,
  type CampaignState,
} from '../engine/campaign';
import {
  GAME_KEY as STORAGE_KEY,
  PREFS_KEY as PREFS_STORAGE_KEY,
  PRE_RESET_KEY,
  resetGame,
  persistGame,
  importGame,
  recoverGame,
  originalSave,
} from './gameStorage';
import { OpeningGuide } from './OpeningGuide';
import { HabitatPanel } from './HabitatPanel';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  autoAllocate,
  withActivity,
  getStructureRates,
  getEffectiveProductionRates,
  initialEconomyState,
  structureCost,
  tryPurchase,
  tryUnlockPolicy,
  tryUnlockUpgrade,
  type ActiveModifier,
  type EconomyState,
} from '../engine/economy';
import {
  saveToString,
  loadSave,
  createCampaignSave,
  type CampaignSaveData,
} from '../engine/save';
import { eras } from '../content/eras';
import { resources, type ResourceId } from '../content/resources';
import {
  allocations,
  EXPLORATION_RATE,
  GATHER_RATES,
  SIM,
  type AllocationType,
} from '../content/allocations';
import { structures } from '../content/structures';
import { policies } from '../content/policies';
import { upgradeDefinitions } from '../content/upgradeDefinitions';
import { events } from '../content/events';

// Static lookup maps so the UI can name a policy's base policy or an upgrade's
// event gate without scanning arrays on every render.
const POLICY_BY_ID = Object.fromEntries(policies.map((p) => [p.id, p]));
const EVENT_BY_ID = Object.fromEntries(events.map((e) => [e.id, e]));

const TICK_MS = 250;

type AllocationTargets = Record<AllocationType, number | null>;

const DEFAULT_PRIORITY: AllocationType[] = [
  'growth',
  'gathering',
  'exploration',
];

function defaultTargets(): AllocationTargets {
  return { growth: null, gathering: null, exploration: null };
}

function loadPrefs(): {
  priority: AllocationType[];
  targets: AllocationTargets;
} {
  try {
    const raw = localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return { priority: DEFAULT_PRIORITY, targets: defaultTargets() };
    const parsed = JSON.parse(raw);
    const order = (
      Array.isArray(parsed.priority) ? parsed.priority : []
    ).filter(
      (t: unknown): t is AllocationType =>
        t === 'growth' || t === 'gathering' || t === 'exploration',
    );
    if (order.length === 3 && new Set(order).size === 3) {
      const targets = defaultTargets();
      for (const type of [
        'growth',
        'gathering',
        'exploration',
      ] as AllocationType[]) {
        const value = parsed.targets?.[type];
        targets[type] =
          typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
            ? Math.floor(value)
            : null;
      }
      return { priority: order, targets };
    }
  } catch {
    /* corrupted preferences: fall back to defaults */
  }
  return { priority: DEFAULT_PRIORITY, targets: defaultTargets() };
}

function compact(n: number): string {
  if (!Number.isFinite(n)) return String(n);
  const abs = Math.abs(n);
  if (abs > 0 && abs < 0.01)
    return n.toFixed(4).replace(/0+$/, '').replace(/\.$/, '');
  if (abs >= 1000) {
    return `${(n / 1000).toFixed(2).replace(/\.0+$/, '')}k`;
  }
  if (abs >= 100) return n.toFixed(0);
  if (abs >= 1) return n.toFixed(1).replace(/\.0$/, '');
  return n.toFixed(2).replace(/\.0+$/, '');
}

function sign(n: number): string {
  if (n > 0.0001) return '+';
  if (n < -0.0001) return '−';
  return '';
}

function buyable(
  state: EconomyState,
  structure: (typeof structures)[number],
): { ok: boolean; reason?: string } {
  const count = state.structures[structure.id] || 0;
  if (structure.maxCount !== undefined && count >= structure.maxCount) {
    return { ok: false, reason: 'Maxed' };
  }
  if (
    structure.prerequisite &&
    (state.structures[structure.prerequisite] || 0) <= 0
  ) {
    const prereq = structures.find((s) => s.id === structure.prerequisite);
    return {
      ok: false,
      reason: `Needs ${prereq?.name ?? structure.prerequisite}`,
    };
  }
  for (const [resource, cost] of Object.entries(
    structureCost(structure, count),
  )) {
    const key = resource as ResourceId;
    const available = state.resources[key] ?? Infinity;
    if (available < cost!) {
      return {
        ok: false,
        reason: `Needs ${compact(cost! - available)} more ${resource}`,
      };
    }
  }
  return { ok: true };
}

// Renders a structure's production/upkeep map as "+3 nutrients · −1 energy"
// style tags. Production is income, upkeep is cost.
function rateTags(
  rates: Partial<Record<ResourceId, number>> | undefined,
  direction = 1,
): ReactNode {
  if (!rates) return null;
  const entries = Object.entries(rates).filter(([, value]) => value !== 0);
  if (entries.length === 0) return null;
  const parts = entries.map(([resource, value]) => {
    const label = (value ?? 0) * direction >= 0 ? '+' : '−';
    return `${label}${compact(Math.abs(value ?? 0))} ${resource}`;
  });
  return <span className="structure-rate-list">{parts.join(' · ')}</span>;
}

// A short, lossless number formatter for per-person/per-structure tooltips,
// where compact()'s rounding would hide values like 0.005.
function shortNum(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(3).replace(/\.0+$/, '');
}

// The explicit buy cost as standalone spans, reused both inline (wrapped in an
// aria-hidden container) and inside the tooltip, where it stays accessible to
// screen readers.
// The per-second effect of *all* owned copies, which is genuinely new
// information versus the per-structure rates shown inline. Builds strings so
// it can be safely joined in a span.
function structureTotalEffect(
  state: EconomyState,
  structure: (typeof structures)[number],
  modifiers: ActiveModifier[],
): ReactNode {
  const rates = getStructureRates(state, structure, structures, modifiers);
  if (!(state.structures[structure.id] ?? 0)) return 'None owned';
  return <>Current owned output: {rateTags(rates)} (current conditions)</>;
}

// Per-person yield text for the allocation tooltips.
function allocationYield(type: AllocationType): ReactNode {
  if (type === 'gathering') {
    return (
      <span className="tooltip-body">
        Base yield: each individual gathers{' '}
        <span className="can">
          {shortNum(GATHER_RATES.nutrients)} nutrients/s
        </span>
        , <span className="can">{shortNum(GATHER_RATES.energy)} energy/s</span>.
      </span>
    );
  }
  if (type === 'exploration') {
    return (
      <span className="tooltip-body">
        Base yield: each explorer finds{' '}
        <span className="can">
          {shortNum(EXPLORATION_RATE.insight)} insight/s
        </span>
        .
      </span>
    );
  }
  return (
    <span className="tooltip-body">
      Each contributor grows{' '}
      <span className="can">{shortNum(SIM.growthRate)} population/s</span>,
      spending{' '}
      <span className="cannot">
        {shortNum(SIM.biomassPerNewPopulation)} biomass per new individual
      </span>
      .
    </span>
  );
}

// The browser lock is held for the lifetime of this mounted game session.
// Other tabs wait, then load the latest save only after ownership transfers.
export function EconomyView() {
  const [owned, setOwned] = useState(false);
  const [lockError, setLockError] = useState(() => !navigator.locks);
  useEffect(() => {
    const controller = new AbortController();
    let release: (() => void) | undefined;
    if (!navigator.locks) return;
    void navigator.locks
      .request(STORAGE_KEY, { signal: controller.signal }, async () => {
        if (controller.signal.aborted) return;
        setOwned(true);
        await new Promise<void>((resolve) => {
          release = resolve;
        });
      })
      .catch(() => {
        if (!controller.signal.aborted) setLockError(true);
      });
    return () => {
      controller.abort();
      release?.();
    };
  }, []);
  if (!owned)
    return (
      <p role="status">
        {lockError
          ? 'This browser cannot safely open the save. Use a browser with session locking enabled.'
          : 'Waiting for the game in another tab to close…'}
      </p>
    );
  return <OwnedEconomyView />;
}

function OwnedEconomyView() {
  const [loaded] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return {
        save: raw
          ? loadSave(raw)
          : createCampaignSave(structuredClone(initialEconomyState)),
        error: '',
      };
    } catch {
      return {
        save: createCampaignSave(structuredClone(initialEconomyState)),
        error:
          'Your saved game could not be opened. It has been preserved. You can export it or recover the previous backup.',
      };
    }
  });
  const [state, setState] = useState<EconomyState>(loaded.save.economy);
  const [saveError, setSaveError] = useState(loaded.error);
  const [originalAvailable, setOriginalAvailable] = useState(() => {
    try {
      return Boolean(originalSave(localStorage));
    } catch {
      return false;
    }
  });
  const [blocked, setBlocked] = useState(Boolean(loaded.error));
  const [campaign, setCampaign] = useState(loaded.save.campaign);
  const [clockReset, setClockReset] = useState(0);
  const latestState = useRef(state);
  const latestCampaign = useRef(campaign);
  useLayoutEffect(() => {
    latestState.current = state;
    latestCampaign.current = campaign;
  }, [state, campaign]);
  const currentSave = useCallback(
    () => createCampaignSave(latestState.current, latestCampaign.current),
    [],
  );
  function applyLoadedSave(next: CampaignSaveData) {
    setClockReset((value) => value + 1);
    latestState.current = next.economy;
    latestCampaign.current = next.campaign;
    setState(next.economy);
    setCampaign(next.campaign);
    try {
      setOriginalAvailable(Boolean(originalSave(localStorage)));
    } catch {
      /* Recovery export stays optional if storage becomes unreadable. */
    }
  }
  function switchChapter(next: CampaignState) {
    try {
      const current = currentSave();
      const save = createCampaignSave(current.economy, next);
      persistGame(localStorage, save, { backupRaw: saveToString(current) });
      applyLoadedSave(save);
      setSaveError('');
    } catch {
      showToast(
        'Chapter change could not be saved. Your current chapter is kept; export before closing.',
      );
    }
  }

  function updateHuman(change: (camp: HumanCamp) => HumanCamp) {
    const current = latestCampaign.current;
    if (blocked || current.activeChapter !== 'human' || !current.human) return;
    const human = change(current.human);
    if (human === current.human) return;
    const next = { ...current, human };
    latestCampaign.current = next;
    setCampaign(next);
  }

  const resetDialog = useRef<HTMLDialogElement>(null);
  const [resetError, setResetError] = useState('');
  const [hasResetBackup, setHasResetBackup] = useState(() => {
    try {
      return Boolean(localStorage.getItem(PRE_RESET_KEY));
    } catch {
      return false;
    }
  });
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);

  // Player-chosen allocation preferences: the order the Auto button fills
  // slots, each slot's optional target cap (null = uncapped), and the manual
  // shift size used by the +/- buttons. These are UI preferences, not colony
  // state, so they live in their own save key rather than the economy save.
  const [priority, setPriority] = useState<AllocationType[]>(
    () => loadPrefs().priority,
  );
  const [targets, setTargets] = useState<AllocationTargets>(
    () => loadPrefs().targets,
  );
  const [shift, setShift] = useState<'1' | '10' | 'all'>('1');

  useEffect(() => {
    const handle = window.setTimeout(() => {
      try {
        localStorage.setItem(
          PREFS_STORAGE_KEY,
          JSON.stringify({ priority, targets }),
        );
      } catch {
        /* storage unavailable: ignore */
      }
    }, 400);
    return () => window.clearTimeout(handle);
  }, [priority, targets]);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2500);
  }, []);

  // The modifiers currently in force: every unlocked policy plus every unlocked
  // upgrade. The engine applies both uniformly, so the tick and the live rates
  // see upgrades without any extra plumbing.
  const activeModifiers = useCallback(
    (from: EconomyState): ActiveModifier[] => [
      ...policies.filter((p) => from.policies[p.id]),
      ...upgradeDefinitions.filter((u) => from.upgrades?.[u.id]),
    ],
    [],
  );

  // Active visible play only. Monotonic time avoids wall-clock corrections;
  // hidden time and suspended callbacks never pay catch-up progress.
  useEffect(() => {
    if (blocked) return;
    const chapter = campaign.activeChapter;
    let previous = performance.now();
    let fractionalMs = 0;
    const reset = () => {
      previous = performance.now();
      fractionalMs = 0;
    };
    document.addEventListener('visibilitychange', reset);
    const handle = window.setInterval(() => {
      const now = performance.now();
      const delta = now - previous;
      previous = now;
      if (document.hidden || delta > 1000 || delta < 0) return;
      const total = delta + fractionalMs;
      const elapsed = Math.floor(total);
      fractionalMs = total - elapsed;
      const currentCampaign = latestCampaign.current;
      if (
        chapter === 'human' &&
        currentCampaign.activeChapter === 'human' &&
        currentCampaign.human
      ) {
        const next = {
          ...currentCampaign,
          human: advanceCamp(currentCampaign.human, elapsed),
        };
        latestCampaign.current = next;
        setCampaign(next);
      } else if (
        chapter === 'origins' &&
        currentCampaign.activeChapter === 'origins'
      ) {
        const current = latestState.current;
        const next = advanceChapter(
          current,
          currentCampaign,
          elapsed,
          activeModifiers(current),
        );
        latestState.current = next;
        setState(next);
      }
    }, TICK_MS);
    return () => {
      window.clearInterval(handle);
      document.removeEventListener('visibilitychange', reset);
    };
  }, [activeModifiers, blocked, campaign.activeChapter, clockReset]);

  // A cadence cannot be starved by the simulation's continuous updates.
  const persist = useCallback(() => {
    if (blocked) return;
    try {
      persistGame(localStorage, currentSave());
      setOriginalAvailable(Boolean(originalSave(localStorage)));
      setSaveError('');
    } catch {
      setSaveError(
        'Saving failed. Your progress is still open here; export a save before closing.',
      );
    }
  }, [blocked, currentSave]);
  useEffect(() => {
    const timer = window.setInterval(persist, 1000);
    const visibility = () => {
      if (document.visibilityState === 'hidden') persist();
    };
    window.addEventListener('pagehide', persist);
    document.addEventListener('visibilitychange', visibility);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('pagehide', persist);
      document.removeEventListener('visibilitychange', visibility);
      persist();
    };
  }, [persist]);

  function recoverBackup() {
    try {
      applyLoadedSave(recoverGame(localStorage));
      setBlocked(false);
      setSaveError('');
    } catch {
      setSaveError(
        'Backup recovery failed. The original save has been preserved.',
      );
    }
  }

  const rates = useMemo(
    () =>
      getEffectiveProductionRates(state, structures, activeModifiers(state)),
    [state, activeModifiers],
  );

  function moveAllocation(type: AllocationType, delta: number) {
    setState((current) => {
      const pop = Math.floor(current.resources.population);
      const currentAlloc = current.allocations[type];
      const total =
        current.allocations.growth +
        current.allocations.gathering +
        current.allocations.exploration;
      const next = Math.max(0, currentAlloc + delta);
      const maxForType =
        pop - (total - currentAlloc) - (current.habitat?.team ?? 0);
      const clamped = Math.min(next, Math.max(0, maxForType));
      return {
        ...current,
        allocations: { ...current.allocations, [type]: clamped },
      };
    });
  }

  function shiftDelta(current: EconomyState): number {
    if (shift === 'all') return Math.floor(current.resources.population);
    return shift === '10' ? 10 : 1;
  }

  function movePriority(index: number, direction: -1 | 1) {
    setPriority((current) => {
      const next: AllocationType[] = [...current];
      const swap = index + direction;
      if (swap < 0 || swap >= next.length) return current;
      const [removed] = next.splice(index, 1);
      if (removed !== undefined) next.splice(swap, 0, removed);
      return next;
    });
  }

  function setTarget(type: AllocationType, value: number | null) {
    setTargets((current) => ({ ...current, [type]: value }));
  }

  function auto() {
    const placed =
      state.allocations.growth +
      state.allocations.gathering +
      state.allocations.exploration;
    const free =
      Math.floor(state.resources.population) -
      placed -
      (state.habitat?.team ?? 0);
    if (free <= 0) return;
    const { success, newState, moved, unallocated } = autoAllocate(
      state,
      priority,
      targets,
    );
    if (success) {
      setState(newState);
      showToast(
        `Auto-assigned ${moved} ${moved === 1 ? 'person' : 'people'} — ${unallocated} left unassigned.`,
      );
    }
  }

  function buy(structure: (typeof structures)[number]) {
    const { success, newState, reason } = campaignPurchase(
      latestState.current,
      latestCampaign.current,
      structure,
    );
    if (success) {
      const name = shortOrigins(latestCampaign.current)
        ? originNames[structure.id]
        : structure.name;
      const next = withActivity(newState, `Built ${name}.`, 'construction');
      latestState.current = next;
      setState(next);
      showToast(`Built ${name}.`);
    } else if (reason) {
      showToast(reason);
    }
  }

  function unlock(policy: (typeof policies)[number]) {
    if (shortOrigins(campaign)) return;
    const { success, newState, reason } = tryUnlockPolicy(state, policy);
    if (success) {
      setState(withActivity(newState, `Unlocked ${policy.name}.`, 'policy'));
      showToast(`Unlocked ${policy.name}.`);
    } else if (reason) {
      showToast(reason);
    }
  }

  function unlockUpgrade(upgrade: (typeof upgradeDefinitions)[number]) {
    if (shortOrigins(campaign)) return;
    const { success, newState, reason } = tryUnlockUpgrade(state, upgrade);
    if (success) {
      setState(withActivity(newState, `Upgraded ${upgrade.name}.`, 'upgrade'));
      showToast(`Upgraded: ${upgrade.name}.`);
    } else if (reason) {
      showToast(reason);
    }
  }

  function exportSave() {
    const saveData = currentSave();
    const blob = new Blob([saveToString(saveData)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `emergence-save-${Date.now()}.json`;
    link.click();
    URL.revokeObjectURL(url);
  }

  function startOver() {
    try {
      const fresh = resetGame(localStorage, currentSave());
      // Update before React renders: lifecycle autosaves must never write the
      // discarded colony back over the newly committed save.
      applyLoadedSave(fresh);
      setPriority(DEFAULT_PRIORITY);
      setTargets(defaultTargets());
      setShift('1');
      setView('Structures');
      setSelectedId(null);
      setPinned(false);
      setSaveError('');
      setHasResetBackup(true);
      resetDialog.current?.close();
      showToast(
        'New colony started. Your previous colony can be exported from Reset game.',
      );
    } catch (error) {
      setResetError(
        error instanceof Error
          ? error.message
          : 'Reset failed. Export your colony before closing.',
      );
    }
  }

  function exportResetBackup() {
    try {
      const raw = localStorage.getItem(PRE_RESET_KEY);
      if (!raw) throw new Error('Missing backup');
      const url = URL.createObjectURL(
        new Blob([raw], { type: 'application/json' }),
      );
      const link = document.createElement('a');
      link.href = url;
      link.download = 'emergence-before-reset.json';
      link.click();
      URL.revokeObjectURL(url);
    } catch {
      setResetError('The previous colony could not be exported.');
    }
  }

  function exportOriginalSave() {
    try {
      const raw = originalSave(localStorage);
      if (!raw) {
        showToast('No original-format save is available.');
        return;
      }
      const url = URL.createObjectURL(
        new Blob([raw], { type: 'application/json' }),
      );
      const link = document.createElement('a');
      link.href = url;
      link.download = 'emergence-original-save.json';
      link.click();
      URL.revokeObjectURL(url);
    } catch {
      showToast('Original save could not be exported.');
    }
  }

  function importSave(file: File) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        if (blocked) {
          showToast('Recover or export the preserved save first.');
          return;
        }
        const parsed = importGame(
          localStorage,
          String(reader.result),
          currentSave(),
        );
        applyLoadedSave(parsed);
        showToast('Save loaded.');
      } catch {
        showToast(
          'Import failed: save data is invalid or storage is unavailable. Current save kept.',
        );
      }
    };
    reader.readAsText(file);
  }

  const importRef = useRef<HTMLInputElement>(null);
  const [view, setView] = useState('Structures');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [pinned, setPinned] = useState(false);
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const selected = structures.find((item) => item.id === selectedId);
  const selectStructure = (id: string, target: HTMLElement) => {
    if (!pinned) {
      setSelectedId(id);
      setAnchor(target);
    }
  };
  useEffect(() => {
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setPinned(false);
        setSelectedId(null);
      }
    };
    window.addEventListener('keydown', escape);
    return () => window.removeEventListener('keydown', escape);
  }, []);

  const saveNotice = saveError ? (
    <div role="alert">
      <p>{saveError}</p>
      {blocked && (
        <>
          <button onClick={recoverBackup}>Recover backup</button>
          {originalAvailable && (
            <button onClick={exportOriginalSave}>Export original save</button>
          )}
          <button
            onClick={() => {
              const raw = localStorage.getItem(STORAGE_KEY);
              if (!raw) return;
              const url = URL.createObjectURL(
                new Blob([raw], { type: 'application/json' }),
              );
              const link = document.createElement('a');
              link.href = url;
              link.download = 'emergence-preserved-save.json';
              link.click();
              URL.revokeObjectURL(url);
            }}
          >
            Export preserved save
          </button>
        </>
      )}
    </div>
  ) : null;
  if (blocked) return saveNotice;

  return (
    <div className="economy">
      {saveNotice}
      <header className="economy-header">
        <div>
          <p className="eyebrow">
            {campaign.activeChapter === 'human'
              ? 'Civilisation'
              : 'The beginning'}
          </p>
          <h2>
            {campaign.activeChapter === 'human'
              ? settlementStage(campaign.human!)
              : shortOrigins(campaign)
                ? 'First life'
                : 'The colony economy'}
          </h2>
        </div>
        <div className="economy-actions">
          <button type="button" onClick={exportSave}>
            Export save
          </button>
          <button type="button" onClick={() => importRef.current?.click()}>
            Load save
          </button>
          <button
            type="button"
            onClick={() => {
              setResetError('');
              resetDialog.current?.showModal();
            }}
          >
            Reset game
          </button>
          <input
            ref={importRef}
            type="file"
            accept="application/json"
            hidden
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) importSave(file);
              e.target.value = '';
            }}
          />
        </div>
      </header>
      <dialog
        ref={resetDialog}
        className="reset-dialog"
        aria-labelledby="reset-title"
        aria-describedby="reset-description"
      >
        <h2 id="reset-title">Start a new colony?</h2>
        <p id="reset-description">
          This resets the whole campaign, including both chapters, policies,
          discoveries, allocation preferences and learning rehearsals in this
          browser. There is no prestige reward.
        </p>
        <p>
          A safety copy of your whole campaign will be kept here. It is replaced
          the next time you reset. Export a save to keep a permanent copy;
          unfinished rehearsals are not included. Original-format recovery files
          are kept.
        </p>
        {resetError && <p role="alert">{resetError}</p>}
        <div className="reset-actions">
          <button
            type="button"
            autoFocus
            onClick={() => resetDialog.current?.close()}
          >
            Cancel
          </button>
          <button type="button" onClick={exportSave}>
            Export save
          </button>
          {hasResetBackup && (
            <button type="button" onClick={exportResetBackup}>
              Export previous colony
            </button>
          )}
          <button type="button" className="danger-button" onClick={startOver}>
            Reset and start over
          </button>
        </div>
      </dialog>
      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
      <section className="campaign-chapter" aria-label="Campaign chapters">
        {campaign.activeChapter === 'origins' &&
          !shortOrigins(campaign) &&
          originsReady(campaign, state) && (
            <>
              <h2>
                {campaign.human ? 'Your human camp' : 'Continue the lineage'}
              </h2>
              <p>
                {campaign.human
                  ? 'Your human camp is preserved. Return whenever you are ready.'
                  : 'Follow a compressed evolutionary journey into human civilisation. Your colony is preserved; the camp starts with separate resources.'}
              </p>
              <button
                onClick={() =>
                  switchChapter(
                    enterHuman(latestCampaign.current, latestState.current),
                  )
                }
              >
                {campaign.human
                  ? 'Return to human camp'
                  : 'Continue to humanity'}
              </button>
            </>
          )}
        {originalAvailable && (
          <button onClick={exportOriginalSave}>Export original save</button>
        )}
      </section>
      {campaign.activeChapter === 'human' ? (
        <SettlementView
          camp={campaign.human!}
          update={updateHuman}
          returnOrigins={() =>
            switchChapter({
              ...latestCampaign.current,
              activeChapter: 'origins',
            })
          }
        />
      ) : shortOrigins(campaign) ? (
        <OriginsView
          state={state}
          campaign={campaign}
          updateTutorial={(originsTutorial) => {
            const next = { ...latestCampaign.current, originsTutorial };
            latestCampaign.current = next;
            setCampaign(next);
          }}
          buy={buy}
          gather={() => {
            const next = gatherOrigins(
              latestState.current,
              latestCampaign.current,
            );
            try {
              const saved = createCampaignSave(next.state, next.campaign);
              persistGame(localStorage, saved, {
                backupRaw: saveToString(currentSave()),
              });
              applyLoadedSave(saved);
            } catch {
              showToast(
                'Gathering mode could not be saved. Export your progress before closing.',
              );
            }
          }}
          resume={() =>
            switchChapter({ ...latestCampaign.current, originsResting: false })
          }
          continueHuman={() =>
            switchChapter(
              enterHuman(latestCampaign.current, latestState.current),
            )
          }
        />
      ) : (
        <div className="economy-layout">
          <aside className="resource-sidebar" aria-labelledby="resources-h">
            <h2 id="resources-h">Resources</h2>
            <ul className="resources">
              {Object.values(resources).map((resource) => {
                const rate = rates[resource.id];
                return (
                  <li key={resource.id}>
                    <details className="resource-details">
                      <summary>
                        <span className="resource-name">{resource.name}</span>
                        <span className="resource-value">
                          {compact(state.resources[resource.id])}
                          <span className="resource-rate">
                            {sign(rate)}
                            {compact(Math.abs(rate))}/s
                          </span>
                        </span>
                      </summary>
                      <p className="hint">{resource.description}</p>
                      {structures
                        .filter((item) => state.structures[item.id])
                        .map((item) => {
                          const contribution = getStructureRates(
                            state,
                            item,
                            structures,
                            activeModifiers(state),
                          )[resource.id];
                          return contribution === 0 ? null : (
                            <p className="resource-breakdown" key={item.id}>
                              {item.name}: {sign(contribution)}
                              {compact(Math.abs(contribution))}/s
                            </p>
                          );
                        })}
                      <p className="resource-breakdown">
                        Population, allocations &amp; habitat net:{' '}
                        {(() => {
                          const other =
                            rate -
                            structures.reduce(
                              (sum, item) =>
                                sum +
                                getStructureRates(
                                  state,
                                  item,
                                  structures,
                                  activeModifiers(state),
                                )[resource.id],
                              0,
                            );
                          return `${sign(other)}${compact(Math.abs(other))}/s`;
                        })()}
                      </p>
                      <p className="resource-breakdown">
                        Actual net: {sign(rate)}
                        {compact(Math.abs(rate))}/s
                      </p>
                    </details>
                  </li>
                );
              })}
            </ul>
          </aside>
          <div className="economy-main">
            <nav className="game-tabs" aria-label="Colony views">
              {['Structures', 'Policies', 'Upgrades', 'Overview'].map(
                (item) => (
                  <button
                    key={item}
                    aria-current={view === item ? 'page' : undefined}
                    onClick={() => setView(item)}
                  >
                    {item}
                  </button>
                ),
              )}
            </nav>

            <div hidden={view !== 'Structures'}>
              <details className="legacy-guide">
                <summary>Guide</summary>
                <OpeningGuide
                  state={state}
                  inspect={(id) => {
                    setAnchor(document.getElementById(`action-${id}`));
                    setSelectedId(id);
                    setPinned(true);
                  }}
                  showPolicies={() => setView('Policies')}
                />
              </details>
            </div>
            <section
              className="panel allocation-panel"
              hidden={view !== 'Structures'}
              aria-labelledby="allocations-h"
            >
              <h2 id="allocations-h">Population allocation</h2>
              <p className="hint">
                {Math.floor(state.resources.population)} individuals. Assign
                them to grow, gather, or explore.
              </p>
              <div className="allocations">
                {allocations.map((allocation) => (
                  <div
                    key={allocation.id}
                    className="allocation tooltip-wrap"
                    aria-describedby={`${allocation.id}-tooltip`}
                  >
                    <span className="allocation-name">{allocation.name}</span>
                    <span className="allocation-controls">
                      <button
                        type="button"
                        aria-label={`Decrease ${allocation.name}`}
                        onClick={() =>
                          moveAllocation(allocation.id, -shiftDelta(state))
                        }
                      >
                        −
                      </button>
                      <span className="allocation-value">
                        {state.allocations[allocation.id]}
                      </span>
                      <button
                        type="button"
                        aria-label={`Increase ${allocation.name}`}
                        onClick={() =>
                          moveAllocation(allocation.id, shiftDelta(state))
                        }
                      >
                        +
                      </button>
                    </span>
                    <span
                      id={`${allocation.id}-tooltip`}
                      className="tooltip"
                      role="tooltip"
                    >
                      {allocationYield(allocation.id)}
                    </span>
                  </div>
                ))}
              </div>

              <details className="allocation-strategy">
                <summary>Assignment preferences</summary>
                <div className="shift-controls">
                  <span className="shift-label">Shift size</span>
                  <div
                    className="shift-buttons"
                    role="group"
                    aria-label="Shift size"
                  >
                    {(['1', '10', 'all'] as const).map((size) => (
                      <button
                        key={size}
                        type="button"
                        className={shift === size ? 'shift-active' : ''}
                        aria-pressed={shift === size}
                        onClick={() => setShift(size)}
                      >
                        {size === 'all' ? 'All' : `×${size}`}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="priority-controls">
                  <span className="priority-label">Auto-assign priority</span>
                  <ul className="priority-list">
                    {priority.map((type, index) => {
                      const name = allocations.find((a) => a.id === type)?.name;
                      return (
                        <li key={type} className="priority-row">
                          <span className="priority-order" aria-hidden="true">
                            {index + 1}
                          </span>
                          <span className="priority-name">{name}</span>
                          <span className="priority-arrow-controls">
                            <button
                              type="button"
                              aria-label={`Raise ${name} in priority`}
                              disabled={index === 0}
                              onClick={() => movePriority(index, -1)}
                            >
                              ‹
                            </button>
                            <button
                              type="button"
                              aria-label={`Lower ${name} in priority`}
                              disabled={index === priority.length - 1}
                              onClick={() => movePriority(index, 1)}
                            >
                              ›
                            </button>
                          </span>
                          <input
                            type="number"
                            min="0"
                            className="priority-target"
                            placeholder="no cap"
                            aria-label={`Target cap for ${name}`}
                            value={targets[type] ?? ''}
                            onChange={(e) => {
                              const raw = e.target.value;
                              setTarget(
                                type,
                                raw === '' ||
                                  !Number.isSafeInteger(Number(raw)) ||
                                  Number(raw) < 0
                                  ? null
                                  : Math.floor(Number(raw)),
                              );
                            }}
                          />
                        </li>
                      );
                    })}
                  </ul>
                </div>

                <button
                  type="button"
                  className="auto-assign"
                  disabled={
                    Math.floor(state.resources.population) -
                      (state.allocations.growth +
                        state.allocations.gathering +
                        state.allocations.exploration +
                        (state.habitat?.team ?? 0)) <=
                    0
                  }
                  onClick={auto}
                >
                  Auto-assign
                </button>
              </details>
            </section>

            <section
              className="panel"
              hidden={view !== 'Structures'}
              aria-labelledby="structures-h"
            >
              <h2 id="structures-h">Structures</h2>
              <ul className="structures">
                {structures.map((structure) => {
                  const count = state.structures[structure.id] ?? 0;
                  const { ok, reason } = buyable(state, structure);
                  return (
                    <StructureButton
                      key={structure.id}
                      structure={structure}
                      count={count}
                      ok={ok}
                      reason={reason}
                      onInspect={(pin, target) => {
                        if (pin) {
                          setAnchor(target);
                          setSelectedId(structure.id);
                          setPinned(true);
                        } else selectStructure(structure.id, target);
                      }}
                      onBuild={() => buy(structure)}
                    />
                  );
                })}
              </ul>
              {selected && view === 'Structures' && (
                <FloatingInspector
                  anchor={anchor}
                  pinned={pinned}
                  label="Structure details"
                  onDismiss={() => {
                    setPinned(false);
                    setSelectedId(null);
                  }}
                >
                  <div className="inspector-header">
                    <p className="eyebrow">
                      {pinned ? 'Pinned details' : 'Structure details'}
                    </p>
                    <button
                      aria-pressed={pinned}
                      onClick={() => setPinned(!pinned)}
                    >
                      {pinned ? 'Unpin' : 'Pin'}
                    </button>
                    <button
                      data-close-inspector
                      aria-label="Close structure details"
                      onClick={() => {
                        setPinned(false);
                        setSelectedId(null);
                      }}
                    >
                      Close
                    </button>
                  </div>
                  <h3>{selected.name}</h3>
                  <details>
                    <summary>About</summary>
                    <p>{selected.description}</p>
                  </details>
                  <dl>
                    <dt>Build one</dt>
                    <dd>
                      {Object.entries(
                        structureCost(
                          selected,
                          state.structures[selected.id] ?? 0,
                        ),
                      ).map(([key, value]) => (
                        <span
                          key={key}
                          className={
                            state.resources[key as ResourceId] >= value!
                              ? 'can'
                              : 'cannot'
                          }
                        >
                          {compact(value!)} {key}{' '}
                        </span>
                      ))}
                    </dd>
                    <dt>Base production</dt>
                    <dd>{rateTags(selected.production)}</dd>
                    <dt>Base upkeep</dt>
                    <dd>{rateTags(selected.upkeep, -1) ?? 'None'}</dd>
                    <dt>Owned contribution</dt>
                    <dd>
                      {structureTotalEffect(
                        state,
                        selected,
                        activeModifiers(state),
                      )}
                    </dd>
                  </dl>
                  {(() => {
                    const result = tryPurchase(state, selected);
                    if (!result.success)
                      return (
                        <p>
                          {buyable(state, selected).reason?.startsWith(
                            'Needs ',
                          ) &&
                          selected.prerequisite &&
                          !state.structures[selected.prerequisite]
                            ? 'Prerequisite not yet built'
                            : 'Not available'}
                        </p>
                      );
                    const nextRates = getEffectiveProductionRates(
                      result.newState,
                      structures,
                      activeModifiers(state),
                    );
                    return (
                      <div className="purchase-preview">
                        <p>Net rates after building · current conditions</p>
                        {Object.values(resources)
                          .filter(
                            (r) =>
                              Math.abs(nextRates[r.id] - rates[r.id]) > 0.00001,
                          )
                          .map((r) => (
                            <p key={r.id}>
                              {r.name}: {sign(rates[r.id])}
                              {compact(Math.abs(rates[r.id]))} →{' '}
                              {sign(nextRates[r.id])}
                              {compact(Math.abs(nextRates[r.id]))}/s
                            </p>
                          ))}
                      </div>
                    );
                  })()}
                  <button
                    className="primary-action"
                    disabled={!buyable(state, selected).ok}
                    onClick={() => buy(selected)}
                  >
                    Build one {selected.name}
                  </button>
                </FloatingInspector>
              )}
            </section>

            <div hidden={view !== 'Structures'}>
              <HabitatPanel state={state} update={setState} />
            </div>
            <section
              className="panel"
              hidden={view !== 'Policies'}
              aria-labelledby="policies-h"
            >
              <h2 id="policies-h">Policies</h2>
              <p className="hint">
                Spend insight to unlock. Each changes how the colony behaves;
                manual strategy stays yours. Later policies gate on earlier
                ones.
              </p>
              <ul className="policies">
                {policies.map((policy) => {
                  const unlocked = state.policies[policy.id];
                  const affordable =
                    state.resources.insight >= policy.unlockInsight;
                  const prereq = policy.requiresPolicy
                    ? POLICY_BY_ID[policy.requiresPolicy]
                    : undefined;
                  const prereqMet = prereq
                    ? Boolean(state.policies[prereq.id])
                    : true;
                  const gated = prereq && !unlocked && !prereqMet;
                  return (
                    <li
                      key={policy.id}
                      className={`policy ${unlocked ? 'unlocked' : 'locked'}`}
                    >
                      <div className="policy-info">
                        <span className="policy-name">
                          {policy.name}
                          <span className="policy-family">{policy.family}</span>
                        </span>
                        <p className="policy-desc">{policy.description}</p>
                        {prereq && (
                          <p className="policy-gate">
                            {unlocked || prereqMet
                              ? `Unlocks once ${prereq.name} is active`
                              : `Requires ${prereq.name}`}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        disabled={unlocked || !affordable || !prereqMet}
                        title={gated ? `Requires ${prereq?.name}` : undefined}
                        onClick={() => unlock(policy)}
                      >
                        {unlocked
                          ? 'Unlocked'
                          : `Unlock (${compact(policy.unlockInsight)} insight)`}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>

            <section
              className="panel"
              hidden={view !== 'Upgrades'}
              aria-labelledby="upgrades-h"
            >
              <h2 id="upgrades-h">Upgrades</h2>
              <p className="hint">
                Two upgrades per policy, unlocked with insight and applied on
                top of their base policy. Some open only after a milestone
                fires.
              </p>
              <ul className="upgrades">
                {upgradeDefinitions.map((upgrade) => {
                  const base = POLICY_BY_ID[upgrade.basePolicy];
                  const gateEvent = upgrade.requiresEvent
                    ? EVENT_BY_ID[upgrade.requiresEvent]
                    : undefined;
                  const unlocked = state.upgrades?.[upgrade.id];
                  const affordable =
                    state.resources.insight >= upgrade.unlockInsight;
                  const baseUnlocked = Boolean(
                    state.policies[upgrade.basePolicy],
                  );
                  const eventMet = gateEvent
                    ? Boolean(state.events?.[gateEvent.id])
                    : true;
                  const gatedByEvent = gateEvent && !unlocked && !eventMet;
                  return (
                    <li
                      key={upgrade.id}
                      className={`upgrade ${unlocked ? 'unlocked' : 'locked'}`}
                    >
                      <div className="upgrade-info">
                        <span className="upgrade-name">
                          {upgrade.name}
                          <span className="upgrade-base">
                            {base?.name ?? upgrade.basePolicy}
                          </span>
                        </span>
                        <p className="upgrade-desc">{upgrade.description}</p>
                        {gateEvent && (
                          <p className="upgrade-gate">
                            {unlocked || eventMet
                              ? `Unlocks once ${gateEvent.name}`
                              : `Requires ${gateEvent.name}`}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        disabled={
                          unlocked || !affordable || !baseUnlocked || !eventMet
                        }
                        title={
                          gatedByEvent
                            ? `Requires ${gateEvent?.name}`
                            : baseUnlocked
                              ? undefined
                              : `Requires ${base?.name}`
                        }
                        onClick={() => unlockUpgrade(upgrade)}
                      >
                        {unlocked
                          ? 'Unlocked'
                          : `Upgrade (${compact(upgrade.unlockInsight)} insight)`}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>

            <section
              className="panel"
              hidden={view !== 'Overview'}
              aria-labelledby="era-h"
            >
              <h2 id="era-h">Your civilisation’s journey</h2>
              <ol className="mini-era-list">
                {eras.map((era) => (
                  <li key={era.id}>
                    <h3>{era.name}</h3> <span>{era.detail}</span>
                  </li>
                ))}
              </ol>
            </section>
          </div>

          <aside className="activity-sidebar" aria-label="Colony activity">
            <section aria-labelledby="events-h">
              <h2 id="events-h">Event log</h2>
              <p className="hint">Latest first · colony time</p>
              <ol className="event-log">
                {[...(state.history ?? [])].reverse().map((entry, index) => (
                  <li key={index}>
                    <span className="log-meta">
                      {entry.time === null
                        ? 'Prior history'
                        : `${Math.floor(entry.time / 60)}:${String(Math.floor(entry.time % 60)).padStart(2, '0')}`}{' '}
                      · {entry.kind}
                    </span>
                    <p>{entry.message}</p>
                  </li>
                ))}
              </ol>
              {!state.history?.length && (
                <p className="hint">
                  Your colony’s story starts here. Build a structure to begin.
                </p>
              )}
              <details>
                <summary>Earlier milestones</summary>
                <ul>
                  {events
                    .filter(
                      (event) =>
                        state.events?.[event.id] &&
                        !state.history?.some(
                          (entry) =>
                            entry.kind === 'milestone' &&
                            entry.message.startsWith(`${event.name}:`),
                        ),
                    )
                    .map((event) => (
                      <li key={event.id}>{event.name} · time unknown</li>
                    ))}
                </ul>
              </details>
            </section>
            <p className="pause-note">Progress pauses when hidden or closed.</p>
          </aside>
        </div>
      )}
    </div>
  );
}
