import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { elapsedMilliseconds } from '../engine/time';
import {
  calculateTick,
  getEffectiveProductionRates,
  initialEconomyState,
  tryPurchase,
  tryUnlockPolicy,
  type EconomyState,
} from '../engine/economy';
import {
  saveToString,
  validateSaveData,
  SAVE_SCHEMA_VERSION,
  type SaveData,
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
import { policies, type PolicyDefinition } from '../content/policies';

const STORAGE_KEY = 'emergence/economy/v1';
const TICK_MS = 250;

function compact(n: number): string {
  if (!Number.isFinite(n)) return String(n);
  const abs = Math.abs(n);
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
  for (const [resource, cost] of Object.entries(structure.cost)) {
    const key = resource as ResourceId;
    const available = state.resources[key] ?? Infinity;
    if (available < cost!) {
      return { ok: false, reason: `Needs ${cost} ${resource}` };
    }
  }
  return { ok: true };
}

// Renders a structure's production/upkeep map as "+3 nutrients · −1 energy"
// style tags. Production is income, upkeep is cost.
function rateTags(
  rates: Partial<Record<ResourceId, number>> | undefined,
): ReactNode {
  if (!rates) return null;
  const entries = Object.entries(rates).filter(([, value]) => value !== 0);
  if (entries.length === 0) return null;
  const parts = entries.map(([resource, value]) => {
    const label = (value ?? 0) >= 0 ? '+' : '−';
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
function costSpans(
  costs: Partial<Record<ResourceId, number>>,
  affordable: boolean,
): ReactNode {
  const entries = Object.entries(costs);
  if (entries.length === 0) return null;
  return (
    <span className="costs">
      {entries.map(([resource, value]) => (
        <span
          key={resource}
          className={`cost ${affordable ? 'cost-ok' : 'cost-no'}`}
        >
          {compact(value ?? 0)} {resource}
        </span>
      ))}
    </span>
  );
}

// The per-second effect of *all* owned copies, which is genuinely new
// information versus the per-structure rates shown inline. Builds strings so
// it can be safely joined in a span.
function structureTotalEffect(
  structure: (typeof structures)[number],
  count: number,
): ReactNode {
  const parts: string[] = [];
  for (const [resource, value] of Object.entries(structure.production)) {
    const v = (value ?? 0) * count;
    if (v === 0) continue;
    parts.push(`${v > 0 ? '+' : '−'}${compact(Math.abs(v))} ${resource}/s`);
  }
  for (const [resource, value] of Object.entries(structure.upkeep ?? {})) {
    const v = (value ?? 0) * count;
    if (v === 0) continue;
    parts.push(`−${compact(Math.abs(v))} ${resource}/s`);
  }
  if (parts.length === 0) return null;
  return 'Total: ' + parts.join(' · ');
}

// Per-person yield text for the allocation tooltips.
function allocationYield(type: AllocationType): ReactNode {
  if (type === 'gathering') {
    return (
      <span className="tooltip-body">
        Each individual gathers{' '}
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
        Each explorer finds{' '}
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
        {shortNum(SIM.biomassPerNewPopulation)} biomass/s
      </span>
      .
    </span>
  );
}

// The game's own "next objective" hint, derived from the live state so the
// player can always read the current bottleneck.
function nextObjective(state: EconomyState): string {
  if (Object.keys(state.structures).length === 0) {
    return 'Buy a Protective Membrane to start gathering nutrients.';
  }
  const rates = getEffectiveProductionRates(state, structures);
  if (rates.energy < 0 && !state.structures.ribosome) {
    return 'Energy is running low. Build a Ribosome to convert nutrients into energy.';
  }
  if (rates.biomass < 0 && !state.structures.colony) {
    return 'Population is stalling on biomass. Build a Colony Cluster to keep growing.';
  }
  if (state.resources.insight < 10) {
    return 'Send explorers to gather insight for policies.';
  }
  return 'Unlock a policy, expand gathering, or grow the population.';
}

export function EconomyView() {
  const [state, setState] = useState<EconomyState>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (validateSaveData(parsed)) {
          return parsed.economy;
        }
      }
    } catch {
      /* corrupted local save: fall back to fresh state */
    }
    return initialEconomyState;
  });

  const lastTickRef = useRef<number | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2500);
  }, []);

  const unlockedPolicies = useCallback(
    (from: EconomyState): PolicyDefinition[] =>
      policies.filter((p) => from.policies[p.id]),
    [],
  );

  // Simulation loop: advance using a real clock guard, so a paused tab does
  // not produce negative or doubled time. lastTickRef seeds on mount.
  useEffect(() => {
    const start = Date.now();
    lastTickRef.current = start;
    const handle = window.setInterval(() => {
      const now = Date.now();
      const elapsedMs = elapsedMilliseconds(lastTickRef.current ?? start, now);
      lastTickRef.current = now;
      setState((current) =>
        calculateTick(
          current,
          structures,
          elapsedMs / 1000,
          unlockedPolicies(current),
        ),
      );
    }, TICK_MS);
    return () => window.clearInterval(handle);
  }, [unlockedPolicies]);

  // Persist to localStorage (debounced), never on every animation frame.
  useEffect(() => {
    const handle = window.setTimeout(() => {
      try {
        const saveData: SaveData = {
          schemaVersion: SAVE_SCHEMA_VERSION,
          timestamp: Date.now(),
          economy: state,
        };
        localStorage.setItem(STORAGE_KEY, saveToString(saveData));
      } catch {
        /* storage full or unavailable: ignore */
      }
    }, 400);
    return () => window.clearTimeout(handle);
  }, [state]);

  const rates = useMemo(
    () =>
      getEffectiveProductionRates(state, structures, unlockedPolicies(state)),
    [state, unlockedPolicies],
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
      const maxForType = pop - (total - currentAlloc);
      const clamped = Math.min(next, Math.max(0, maxForType));
      return {
        ...current,
        allocations: { ...current.allocations, [type]: clamped },
      };
    });
  }

  function buy(structure: (typeof structures)[number]) {
    const { success, newState, reason } = tryPurchase(state, structure);
    if (success) {
      setState(newState);
      showToast(`Built ${structure.name}.`);
    } else if (reason) {
      showToast(reason);
    }
  }

  function unlock(policy: (typeof policies)[number]) {
    const { success, newState, reason } = tryUnlockPolicy(state, policy);
    if (success) {
      setState(newState);
      showToast(`Unlocked ${policy.name}.`);
    } else if (reason) {
      showToast(reason);
    }
  }

  function exportSave() {
    const saveData: SaveData = {
      schemaVersion: SAVE_SCHEMA_VERSION,
      timestamp: Date.now(),
      economy: state,
    };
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

  function importSave(file: File) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!validateSaveData(parsed)) {
          showToast('Import failed: save data is invalid. Current save kept.');
          return;
        }
        setState(parsed.economy);
        showToast('Save loaded.');
      } catch {
        showToast('Import failed: not valid JSON. Current save kept.');
      }
    };
    reader.readAsText(file);
  }

  const importRef = useRef<HTMLInputElement>(null);

  return (
    <div className="economy">
      <header className="economy-header">
        <h1>The Colony Economy</h1>
        <div className="economy-actions">
          <button type="button" onClick={exportSave}>
            Export save
          </button>
          <button type="button" onClick={() => importRef.current?.click()}>
            Load save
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

      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}

      <p className="objective">Next: {nextObjective(state)}</p>

      <div className="economy-layout">
        <div className="economy-main">
          <section className="panel" aria-labelledby="allocations-h">
            <h2 id="allocations-h">Population allocation</h2>
            <p className="hint">
              {Math.floor(state.resources.population)} individuals. Assign them
              to grow, gather, or explore.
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
                      onClick={() => moveAllocation(allocation.id, -1)}
                    >
                      −
                    </button>
                    <span className="allocation-value">
                      {state.allocations[allocation.id]}
                    </span>
                    <button
                      type="button"
                      aria-label={`Increase ${allocation.name}`}
                      onClick={() => moveAllocation(allocation.id, 1)}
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
          </section>

          <section className="panel" aria-labelledby="structures-h">
            <h2 id="structures-h">Structures</h2>
            <ul className="structures">
              {structures.map((structure) => {
                const count = state.structures[structure.id] || 0;
                const { ok, reason } = buyable(state, structure);
                const maxed =
                  structure.maxCount !== undefined &&
                  count >= structure.maxCount;

                const tooltipId = `struct-tooltip-${structure.id}`;
                const cost = costSpans(structure.cost, ok);
                const tooltipBits: ReactNode[] = [];
                if (cost) {
                  tooltipBits.push(
                    <span key="cost" className="tooltip-cost">
                      {cost}
                    </span>,
                  );
                }
                const effect = structureTotalEffect(structure, count);
                if (effect) {
                  tooltipBits.push(
                    <span key="effect" className="eff">
                      {effect}
                    </span>,
                  );
                }
                const prereq = structure.prerequisite
                  ? structures.find((s) => s.id === structure.prerequisite)
                  : undefined;
                if (prereq) {
                  tooltipBits.push(
                    <span key="req" className="req">
                      Requires {prereq.name}
                    </span>,
                  );
                }
                if (structure.maxCount !== undefined) {
                  tooltipBits.push(
                    <span key="cap" className="cap">
                      Max {structure.maxCount}
                      {maxed ? ' (built)' : ''}
                    </span>,
                  );
                }

                return (
                  <li
                    key={structure.id}
                    className="structure tooltip-wrap"
                    aria-describedby={tooltipId}
                  >
                    <div className="structure-info">
                      <span className="structure-name">
                        {structure.name}{' '}
                        <span className="structure-count">×{count}</span>
                      </span>
                      <p className="structure-desc">{structure.description}</p>
                      <p className="structure-rates">
                        {rateTags(structure.production)}{' '}
                        {rateTags(structure.upkeep)}
                      </p>
                    </div>
                    <div className="structure-buy">
                      {cost && (
                        <div className="structure-costs" aria-hidden="true">
                          {cost}
                        </div>
                      )}
                      <button
                        type="button"
                        disabled={!ok}
                        title={reason ?? ''}
                        aria-label={
                          !ok && reason
                            ? `Build ${structure.name}: ${reason}`
                            : undefined
                        }
                        aria-describedby={tooltipId}
                        onClick={() => buy(structure)}
                      >
                        {maxed ? 'Maxed' : 'Build'}
                      </button>
                    </div>
                    <span id={tooltipId} className="tooltip" role="tooltip">
                      {tooltipBits.length > 0 ? (
                        tooltipBits
                      ) : (
                        <span className="muted">Buy to see its effects.</span>
                      )}
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>

          <section className="panel" aria-labelledby="policies-h">
            <h2 id="policies-h">Policies</h2>
            <p className="hint">
              Spend insight to unlock. Each changes how the colony behaves;
              manual strategy stays yours.
            </p>
            <ul className="policies">
              {policies.map((policy) => {
                const unlocked = state.policies[policy.id];
                const affordable =
                  state.resources.insight >= policy.unlockInsight;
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
                    </div>
                    <button
                      type="button"
                      disabled={unlocked || !affordable}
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

          <section className="panel" aria-labelledby="era-h">
            <h2 id="era-h">The journey</h2>
            <ol className="mini-era-list">
              {eras.map((era) => (
                <li key={era.id}>
                  <strong>{era.name}</strong> <span>{era.detail}</span>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <aside className="resource-sidebar" aria-labelledby="resources-h">
          <h2 id="resources-h">Resources</h2>
          <ul className="resources">
            {Object.values(resources).map((resource) => {
              const rate = rates[resource.id];
              return (
                <li
                  key={resource.id}
                  className="tooltip-wrap"
                  aria-describedby={`${resource.id}-tooltip`}
                >
                  <span className="resource-name">{resource.name}</span>
                  <span className="resource-value">
                    {compact(state.resources[resource.id])}{' '}
                    <span className="resource-rate">
                      {sign(rate)}
                      {compact(Math.abs(rate))}/s
                    </span>
                  </span>
                  <span
                    id={`${resource.id}-tooltip`}
                    className="tooltip"
                    role="tooltip"
                  >
                    {resource.description}
                  </span>
                </li>
              );
            })}
          </ul>
        </aside>
      </div>
    </div>
  );
}
