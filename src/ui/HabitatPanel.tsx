import { LearningLab } from './LearningLab';
import {
  actions,
  expedition,
  fieldSurveys,
  surveyEffortRequired,
  lagoonProjectCost,
  type ForageGoal,
} from '../content/habitat';
import {
  configureHabitat,
  tideAt,
  initialProgress,
  discoveryCount,
  completeLagoonProject,
  chooseHabitatZone,
} from '../engine/habitat';
import type { EconomyState } from '../engine/economy';

export function HabitatPanel({
  state,
  update,
}: {
  state: EconomyState;
  update: (change: (current: EconomyState) => EconomyState) => void;
}) {
  const h = state.habitat;
  const configure = (patch: Parameters<typeof configureHabitat>[1]) =>
    update((current) => configureHabitat(current, patch));
  if (!h)
    return (
      <section className="habitat-panel" aria-labelledby="habitat-h">
        <h2 id="habitat-h">Tidal Shallows</h2>
        <p className="hint">
          A changing habitat for a small gathering and exploration team. Your
          existing colony keeps running.
        </p>
        <button
          disabled={!state.structures.membrane}
          onClick={() => configure({})}
        >
          Enter Tidal Shallows
        </button>
        {!state.structures.membrane && (
          <p className="hint">Build a Protective Membrane first.</p>
        )}
      </section>
    );
  const tide = tideAt(h);
  const progress = h.progress ?? initialProgress();
  const canFund =
    discoveryCount(h) === 3 &&
    Object.entries(lagoonProjectCost).every(
      ([key, cost]) =>
        state.resources[key as keyof typeof lagoonProjectCost] >= cost,
    );
  const free =
    Math.floor(state.resources.population) -
    Object.values(state.allocations).reduce((a, b) => a + b, 0) -
    h.team;
  return (
    <section className="habitat-panel" aria-labelledby="habitat-h">
      <div className="habitat-heading">
        <h2 id="habitat-h">Tidal Shallows</h2>
        <span>
          {tide.phase.name} · {Math.ceil(tide.remainingMs / 1000)}s remaining
        </span>
      </div>
      <p className="hint">
        {tide.phase.cue} Tide bonuses affect this team only.
      </p>
      <section aria-label="Habitat discoveries">
        <h3>Chart a sheltered lagoon</h3>
        <p className="hint">
          Fund exploration in each tide phase to chart a route. Basic
          exploration earns insight; these field surveys belong to the habitat
          team. Bigger teams chart faster; interrupted expeditions count only
          funded effort.
        </p>
        {fieldSurveys.map((s) => (
          <div key={s.phase}>
            <label>
              {s.name} ·{' '}
              {Math.floor(
                (100 * progress.surveys[s.phase]) / surveyEffortRequired,
              )}
              % surveyed{' '}
              <progress
                aria-label={s.name}
                max={surveyEffortRequired}
                value={progress.surveys[s.phase]}
              />
            </label>
            <p className="hint">{s.detail}</p>
          </div>
        ))}
        {!progress.lagoonUnlocked ? (
          <>
            <button
              disabled={!canFund}
              onClick={() => update(completeLagoonProject)}
            >
              Establish sheltered lagoon · 80 nutrients / 40 energy / 5 biomass
            </button>
            <p className="hint">
              Requires all three surveys. Pay once when you choose; nothing is
              spent automatically.
            </p>
          </>
        ) : (
          <div
            className="habitat-actions"
            role="group"
            aria-label="Foraging location"
          >
            {(['shallows', 'lagoon'] as const).map((zone) => (
              <button
                key={zone}
                aria-pressed={progress.zone === zone}
                onClick={() => update((s) => chooseHabitatZone(s, zone))}
              >
                {zone === 'shallows' ? 'Tidal shallows' : 'Sheltered lagoon'}
              </button>
            ))}
            <p className="hint">
              The lagoon offers steadier gathering and cheaper exploration, with
              lower peak insight yields. The shallows retain stronger tidal
              opportunities.
            </p>
          </div>
        )}
      </section>
      <div className="habitat-controls">
        <label>
          Delegated team{' '}
          <input
            type="number"
            min="0"
            max={Math.min(expedition.teamLimit, h.team + free)}
            value={h.team}
            onChange={(e) => configure({ team: Number(e.target.value) })}
          />
        </label>
        <span className="hint">{free} unassigned · up to 4 delegated</span>
        <label>
          Protected nutrients{' '}
          <input
            type="number"
            min="0"
            value={h.nutrientFloor}
            onChange={(e) =>
              configure({ nutrientFloor: Number(e.target.value) })
            }
          />
        </label>
        <label>
          Protected energy{' '}
          <input
            type="number"
            min="0"
            value={h.energyFloor}
            onChange={(e) => configure({ energyFloor: Number(e.target.value) })}
          />
        </label>
      </div>
      <div
        className="habitat-actions"
        role="group"
        aria-label="Manual foraging action"
      >
        {actions.map((action) => (
          <button
            key={action}
            aria-pressed={h.mode === 'manual' && h.action === action}
            onClick={() => configure({ mode: 'manual', action })}
          >
            {action === 'gather'
              ? 'Gather'
              : action === 'mixed'
                ? 'Split team'
                : 'Explore'}
          </button>
        ))}
      </div>
      <div className="habitat-controls">
        <label>
          Foraging goal{' '}
          <select
            value={h.goal}
            onChange={(e) => configure({ goal: e.target.value as ForageGoal })}
          >
            <option value="steady">Steady discoveries</option>
            <option value="discovery">Rapid discovery</option>
            <option value="reserves">Reliable reserves</option>
          </select>
        </label>
        <button
          aria-pressed={h.mode === 'fixed'}
          onClick={() =>
            configure({ mode: h.mode === 'fixed' ? 'manual' : 'fixed' })
          }
        >
          {h.mode === 'fixed' ? 'Return to manual' : 'Use fixed reserve policy'}
        </button>
      </div>
      <p className="habitat-response">
        {h.team === 0
          ? 'No team assigned. Assign unallocated population to begin.'
          : `${h.mode === 'fixed' ? 'Fixed rule' : h.mode === 'learned' ? 'Learned policy' : 'Manual'} · ${h.action}. ${h.reason}`}
      </p>
      <p className="hint">
        Fixed rules reconsider every 5 seconds. Split assigns half the team
        (rounded down) to exploration. Learned control, when qualified and
        explicitly adopted, holds choices for 15 seconds. Manual controls take
        over immediately.
      </p>
      {h.interrupted && (
        <p className="cannot" role="status">
          Exploration is supply-limited. Gather or reduce the expedition team to
          replenish supplies.
        </p>
      )}
      <details>
        <summary>Costs and results</summary>
        <p className="hint">
          Per explorer/s now:{' '}
          {(expedition.insight * tide.phase.discovery).toFixed(3)} insight,
          costing {(expedition.nutrients * tide.phase.cost).toFixed(2)}{' '}
          nutrients and {(expedition.energy * tide.phase.cost).toFixed(2)}{' '}
          energy. Per gatherer/s:{' '}
          {(expedition.gatherNutrients * tide.phase.gather).toFixed(2)}{' '}
          nutrients + {expedition.gatherEnergy} energy.
        </p>
        <p className="hint">
          Reserves restrict expedition spending only. Colony upkeep and your
          purchases may cross them. Supply shortage slows or pauses exploration
          without deaths; paused explorers stay assigned until you redirect
          them.
        </p>
        <dl className="habitat-metrics">
          <dt>Team insight earned</dt>
          <dd>{h.metrics.insight.toFixed(2)}</dd>
          <dt>Nutrients gathered / spent</dt>
          <dd>
            {h.metrics.nutrientsGathered.toFixed(2)} /{' '}
            {h.metrics.nutrientsSpent.toFixed(2)}
          </dd>
          <dt>Energy gathered / spent</dt>
          <dd>
            {h.metrics.energyGathered.toFixed(2)} /{' '}
            {h.metrics.energySpent.toFixed(2)}
          </dd>
          <dt>Exploration interrupted</dt>
          <dd>{h.metrics.interruptedSeconds.toFixed(1)}s</dd>
        </dl>
        <p className="hint">
          Totals since entering this habitat; changing modes does not reset
          them. These are live results, not a controlled policy comparison.
        </p>
      </details>
      <details>
        <summary>Science and simplification</summary>
        <p className="hint">
          Real tides replenish pools and alter conditions. This fast three-phase
          cycle, insight resource and centrally directed team simplify that
          ecology; fixed rules are authored automation, not microbial
          intelligence or reinforcement learning.
        </p>
      </details>
      <LearningLab state={state} update={update} />
    </section>
  );
}
