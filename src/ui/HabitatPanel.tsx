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
import { surveyOpportunity } from './openingAdvice';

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
      <section
        className="habitat-panel habitat-entry"
        aria-labelledby="habitat-h"
      >
        <div>
          <h2 id="habitat-h">Tidal Shallows</h2>
          <p className="hint">
            A small expedition with changing tides, unique field surveys and
            optional learned control.
          </p>
        </div>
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
  const tide = tideAt(h),
    progress = h.progress ?? initialProgress(),
    charted = discoveryCount(h);
  const canFund =
    charted === 3 &&
    Object.entries(lagoonProjectCost).every(
      ([key, cost]) =>
        state.resources[key as keyof typeof lagoonProjectCost] >= cost,
    );
  const free =
    Math.floor(state.resources.population) -
    Object.values(state.allocations).reduce((a, b) => a + b, 0) -
    h.team;
  const afterNutrients =
      state.resources.nutrients - lagoonProjectCost.nutrients,
    afterEnergy = state.resources.energy - lagoonProjectCost.energy;
  const crossesFloor =
    afterNutrients < h.nutrientFloor || afterEnergy < h.energyFloor;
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
        <span className="hint">
          {h.team} on expedition · {free} unassigned · ordinary allocations stay
          separate
        </span>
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
          : h.mode === 'learned'
            ? `Learned policy · ${h.action}. Next decision in ${Math.max(0, Math.ceil(((h.decisionUntilMs ?? h.elapsedMs) - h.elapsedMs) / 1000))}s. Manual actions take over immediately.`
            : h.mode === 'manual'
              ? `Manual · ${h.action}. You choose when to change jobs.`
              : `Fixed rule · ${h.action}. ${h.reason}`}
      </p>
      {h.interrupted && (
        <p className="cannot" role="status">
          Exploration is supply-limited. Gather to rebuild supplies; colony
          upkeep continues and no individuals are lost.
        </p>
      )}
      <p className="survey-opportunity">{surveyOpportunity(state)}</p>
      <details className="habitat-options">
        <summary>Goals and protected supplies</summary>
        <div className="habitat-controls">
          <label>
            Foraging goal{' '}
            <select
              value={h.goal}
              onChange={(e) =>
                configure({ goal: e.target.value as ForageGoal })
              }
            >
              <option value="steady">Steady discoveries</option>
              <option value="discovery">Rapid discovery</option>
              <option value="reserves">Reliable reserves</option>
            </select>
          </label>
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
              onChange={(e) =>
                configure({ energyFloor: Number(e.target.value) })
              }
            />
          </label>
        </div>
        <p className="hint">
          Explorers spend only supplies above these limits. Purchases and colony
          upkeep can use them. Fixed rules reconsider every 5 seconds; adopted
          learned decisions last 15 seconds. Manual buttons take over
          immediately. Changing these settings pauses learned control until the
          new setup is evaluated.
        </p>
      </details>
      <details className="survey-details">
        <summary>Field surveys · {charted}/3 charted</summary>
        <section aria-label="Habitat discoveries">
          <p className="hint">
            Paid exploration charts the current tide. Bigger teams chart faster;
            interrupted expeditions count only funded effort. Basic exploration
            earns insight without these surveys.
          </p>
          {fieldSurveys.map((s) => (
            <div key={s.phase}>
              <label>
                {s.name} ·{' '}
                {Math.floor(
                  (100 * progress.surveys[s.phase]) / surveyEffortRequired,
                )}
                % surveyed
                <progress
                  aria-label={s.name}
                  max={surveyEffortRequired}
                  value={progress.surveys[s.phase]}
                />
              </label>
              <p className="hint">{s.detail}</p>
            </div>
          ))}
        </section>
      </details>
      {charted === 3 && !progress.lagoonUnlocked && (
        <section
          className="lagoon-project"
          aria-label="Sheltered lagoon investment"
        >
          <h3>Choose a calmer foraging ground</h3>
          <p className="hint">
            Steadier gathering and at least 25% cheaper expeditions, with lower
            peak insight than the shallows. You keep access to both locations.
          </p>
          <p>Cost: 80 nutrients · 40 energy · 5 biomass</p>
          <button
            disabled={!canFund}
            onClick={() => update(completeLagoonProject)}
          >
            Establish sheltered lagoon
          </button>
          {canFund ? (
            <>
              <p className="hint">
                After funding: {afterNutrients.toFixed(1)} nutrients ·{' '}
                {afterEnergy.toFixed(1)} energy ·{' '}
                {(state.resources.biomass - 5).toFixed(1)} biomass.
              </p>
              {crossesFloor && (
                <p className="cannot">
                  This purchase leaves supplies below your expedition reserves.
                  Gathering first keeps a larger operating buffer; funding now
                  may pause exploration.
                </p>
              )}
            </>
          ) : (
            <p className="hint">
              Still needed:{' '}
              {Object.entries(lagoonProjectCost)
                .filter(
                  ([key, cost]) =>
                    state.resources[key as keyof typeof lagoonProjectCost] <
                    cost,
                )
                .map(
                  ([key, cost]) =>
                    `${(cost - state.resources[key as keyof typeof lagoonProjectCost]).toFixed(1)} ${key}`,
                )
                .join(' · ')}
              . Pay once when you choose.
            </p>
          )}
        </section>
      )}
      {progress.lagoonUnlocked && (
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
            Lagoon: steadier gathering and cheaper expeditions. Shallows: higher
            tidal peaks. Location changes pause learned control.
          </p>
        </div>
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
          nutrients + {expedition.gatherEnergy} energy. Split sends half the
          team, rounded down, exploring.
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
          Totals since entering this habitat; settings do not reset them. These
          live totals are separate from controlled simulated comparisons.
        </p>
      </details>
      <details>
        <summary>Science and simplification</summary>
        <p className="hint">
          Real tides replenish pools and alter conditions. This fast three-phase
          cycle, insight resource and centrally directed team simplify that
          ecology. Fixed rules are authored automation; the learning experiment
          fits responses from simulated outcomes, rather than modelling
          microbial intelligence.
        </p>
      </details>
      <LearningLab state={state} update={update} />
    </section>
  );
}
