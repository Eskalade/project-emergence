import { gatheringBalance } from './openingAdvice';
import { trialReasons, insightComparison } from './learningPresentation';
import { useLayoutEffect, useRef, useState } from 'react';
import { tidalPhases } from '../content/habitat';
import type { EconomyState } from '../engine/economy';
import {
  CONTROLLERS,
  TRAINING_EPISODES,
  contextKey,
  startTraining,
  loadJob,
  serializeJob,
  type TrainingJob,
  type Evaluation,
  type PolicyName,
} from '../engine/learning';
import {
  adoptPolicy,
  revertPolicy,
  validSlot,
  policyMismatch,
} from '../engine/policyModel';
import type { WorkerInput, WorkerOutput } from '../engine/learning.worker';
const KEY = 'emergence/rehearsal/v3';
const names: Record<PolicyName, string> = {
  learned: 'Trained candidate',
  untrained: 'Untrained policy',
  fixed: 'Original fixed reserve policy',
  survey: 'Survey-aware fixed policy',
  established: 'Established policy',
  legacy: 'Basic free exploration',
  gather: 'Always gather',
  mixed: 'Always split',
  explore: 'Always explore',
};
export function LearningLab({
  state,
  update,
}: {
  state: EconomyState;
  update: (change: (s: EconomyState) => EconomyState) => void;
}) {
  const [saved] = useState(() => {
    try {
      const raw = localStorage.getItem(KEY);
      return { job: raw ? loadJob(raw) : null, error: '' };
    } catch {
      return {
        job: null,
        error:
          'Saved rehearsal could not be loaded. Your colony is unaffected.',
      };
    }
  });
  const [job, setJob] = useState<TrainingJob | null>(saved.job);
  const [running, setRunning] = useState(false);
  const [pausing, setPausing] = useState(false);
  const [comparisons, setComparisons] = useState(0);
  const [report, setReport] = useState<Evaluation | null>(null);
  const [error, setError] = useState(saved.error);
  const worker = useRef<Worker | null>(null);
  const active = useRef(false);
  useLayoutEffect(() => {
    const w = new Worker(
      new URL('../engine/learning.worker.ts', import.meta.url),
      { type: 'module' },
    );
    worker.current = w;
    w.onmessage = (event: MessageEvent<WorkerOutput>) => {
      const m = event.data;
      if (m.type === 'discarded') {
        active.current = false;
        setJob(null);
        setReport(null);
        setComparisons(0);
        setRunning(false);
        setPausing(false);
        try {
          localStorage.removeItem(KEY);
        } catch {
          setError(
            'Saved rehearsal could not be removed. Your colony is unaffected.',
          );
        }
        return;
      }
      if (m.type === 'error') {
        active.current = false;
        setError(m.message);
        setPausing(false);
        setRunning(false);
        return;
      }
      setJob(m.job);
      try {
        localStorage.setItem(KEY, serializeJob(m.job));
      } catch {
        setError('Rehearsal could not be saved. Your colony save is separate.');
      }
      if (m.type === 'done') {
        active.current = false;
        setPausing(false);
        setReport(m.report);
        setComparisons(12);
        setRunning(false);
      } else {
        setComparisons(m.comparisons);
        if (m.paused) {
          active.current = false;
          setRunning(false);
          setPausing(false);
        }
      }
    };
    w.onerror = () => {
      active.current = false;
      setError(
        'Rehearsal stopped unexpectedly. Resume from the last checkpoint.',
      );
      setRunning(false);
      setPausing(false);
    };
    const pause = () => {
      if (!active.current) return;
      setPausing(true);
      w.postMessage({ type: 'pause' } satisfies WorkerInput);
    };
    const visibility = () => {
      if (document.hidden) pause();
    };
    document.addEventListener('visibilitychange', visibility);
    window.addEventListener('pagehide', pause);
    return () => {
      w.onmessage = null;
      w.onerror = null;
      w.terminate();
      worker.current = null;
      document.removeEventListener('visibilitychange', visibility);
      window.removeEventListener('pagehide', pause);
    };
  }, []);
  const run = (next: TrainingJob) => {
    if (document.hidden) return;
    setJob(next);
    setReport(null);
    setComparisons(0);
    setError('');
    setRunning(true);
    active.current = true;
    worker.current?.postMessage({
      type: 'run',
      job: next,
    } satisfies WorkerInput);
  };
  const slot =
    job && report
      ? {
          model: job.learner,
          evidence: report.evidence,
          returnMode: 'fixed' as const,
          returnAction: 'gather' as const,
        }
      : null;
  const controlling =
    !!slot &&
    state.habitat?.mode === 'learned' &&
    state.learnedPolicy?.evidence.modelHash === slot.evidence.modelHash &&
    !policyMismatch(state, state.learnedPolicy);
  const mismatch =
    slot && !controlling ? policyMismatch(state, slot, true) : null;
  const balance = gatheringBalance(state);
  const canAdopt =
    !!slot &&
    validSlot(slot) &&
    !mismatch &&
    !running &&
    !controlling &&
    !!state.habitat?.team;
  return (
    <details className="learning-lab">
      <summary>Learning experiment · simulated rehearsals</summary>
      <p className="hint">
        Try a learned foraging approach on a copy of your colony, then decide
        whether it is worth adopting. Trials spend no live supplies and award no
        live discoveries. Manual and fixed control keep working.
      </p>
      {balance.energy < -0.001 && (
        <p className="cannot" role="status">
          Even while the team gathers, full operating energy use exceeds income.
          Consider energy production before training; learning cannot create a
          missing supply.
        </p>
      )}
      {balance.nutrients < -0.001 && (
        <p className="cannot" role="status">
          This tide's gathering cannot cover full operating nutrient demand. Add
          supply, reduce demand or build a buffer before relying on a trial.
        </p>
      )}
      <p className="hint">
        Finish your current build first: structures, allocations and goal
        changes make the earlier comparison stale. Training pauses when hidden;
        resume it explicitly.
      </p>
      <div className="habitat-actions">
        <button
          disabled={!state.habitat?.team || running}
          onClick={() => {
            try {
              run(startTraining(state));
            } catch (e) {
              setError(String(e));
            }
          }}
        >
          Start learning experiment
        </button>
        {job && (
          <button
            disabled={pausing}
            onClick={() => {
              if (running) {
                setPausing(true);
                worker.current?.postMessage({
                  type: 'pause',
                } satisfies WorkerInput);
              } else run(job);
            }}
          >
            {running
              ? 'Pause experiment'
              : job.learner.episodes < TRAINING_EPISODES
                ? 'Resume experiment'
                : 'Evaluate frozen candidate'}
          </button>
        )}
        {job && (
          <button
            disabled={pausing}
            onClick={() => {
              setPausing(true);
              worker.current?.postMessage({
                type: 'discard',
              } satisfies WorkerInput);
            }}
          >
            Discard rehearsal
          </button>
        )}
      </div>
      {error && <p role="alert">{error}</p>}
      {job && (
        <>
          <p className="hint" role="status">
            {running
              ? job.learner.episodes < TRAINING_EPISODES
                ? 'Learning from experienced outcomes'
                : 'Comparing frozen policies'
              : 'Experiment paused / completed'}{' '}
            · {job.learner.episodes}/{TRAINING_EPISODES} rehearsals ·{' '}
            {comparisons}/12 comparisons
          </p>
          <progress
            max={TRAINING_EPISODES}
            value={job.learner.episodes}
            aria-label="Learning rehearsals"
          />
          <p className="hint">
            Snapshot: {job.snapshot.habitat!.team} team ·{' '}
            {job.snapshot.habitat!.goal} goal ·{' '}
            {job.snapshot.resources.nutrients.toFixed(1)} nutrients /{' '}
            {job.snapshot.resources.energy.toFixed(1)} energy. All controllers
            use matching starting conditions. Checkpoints save every 25
            rehearsals; closing abruptly can lose the last unfinished batch of
            training.
          </p>
          {contextKey(state) !== job.context && (
            <p className="cannot">
              Your build, allocations, team settings or location changed. Start
              a new experiment for the current setup.
            </p>
          )}
        </>
      )}
      {job?.learner.episodes === TRAINING_EPISODES && (
        <details className="learned-habits">
          <summary>What the candidate learned</summary>
          <p className="hint">
            Preferred surplus above your protected reserves before full-team
            exploration. Half these targets allow a split team, when the
            spending budget permits. These targets were fitted from simulated
            expedition outcomes; the reserve safeguard is authored.
          </p>
          <table>
            <thead>
              <tr>
                <th>Tide</th>
                <th>Extra nutrients</th>
                <th>Extra energy</th>
              </tr>
            </thead>
            <tbody>
              {tidalPhases.map((p, i) => (
                <tr key={p.id}>
                  <th>{p.name}</th>
                  <td>{job.learner.parameters[i * 2]!.toFixed(1)}</td>
                  <td>{job.learner.parameters[i * 2 + 1]!.toFixed(1)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="hint">
            An unfinished survey reduces both preferred targets by{' '}
            {job.learner.parameters[6]!.toFixed(1)}. Results apply to this
            colony setup; lower targets do not bypass expedition costs.
          </p>
        </details>
      )}
      {report && (
        <section aria-label="Learning comparison">
          <h3>
            {report.improved
              ? 'Candidate passed the comparison gate'
              : 'Candidate has not cleared the comparison gate'}
          </h3>
          <p className="trial-result-lead">{insightComparison(report)}</p>
          <p className="hint">
            Mean per simulated three-cycle expedition. Compare discoveries,
            supply pauses and job changes as well as insight; a larger score is
            not a resource payout.
          </p>
          <div className="comparison-scroll">
            <table aria-label="Practical trial comparison">
              <thead>
                <tr>
                  <th>Controller</th>
                  <th>Insight</th>
                  <th>Surveys</th>
                  <th>Supply pauses (s)</th>
                  <th>Job changes</th>
                </tr>
              </thead>
              <tbody>
                {(['learned', 'survey', 'established'] as const).map((name) => (
                  <tr key={name}>
                    <th>{names[name]}</th>
                    <td>{report.means[name].insight.toFixed(1)}</td>
                    <td>{report.means[name].discoveries.toFixed(2)}</td>
                    <td>{report.means[name].interrupted.toFixed(1)}</td>
                    <td>{report.means[name].switches.toFixed(1)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {report.failures.length > 0 && (
            <ul className="cannot">
              {trialReasons(report.failures).map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
          )}
          <p className="hint">
            {report.improved
              ? 'The candidate cleared every decision check for its snapshot. Adopt it only if the trade-offs below suit your next investment.'
              : 'This trial cost no live supplies. Keep manual or fixed control, or change the colony before trying again.'}
          </p>
          {mismatch && (
            <p className="cannot">
              {mismatch}. Rehearse the current colony before adoption.
            </p>
          )}
          <button
            disabled={!canAdopt}
            onClick={() => {
              if (job && report)
                update((s) => adoptPolicy(s, job.learner, report.evidence));
            }}
          >
            {controlling
              ? 'Policy controlling this team'
              : 'Adopt evaluated policy'}
          </button>
          <p className="hint">
            Live learning is frozen: no random experiments. Decisions last 15
            seconds. A conservative supply budget restricts exploration;
            unsupported colony settings restore fixed rules. Quarter-second
            spending protection remains active. Manual takeover is immediate.
          </p>
          <details>
            <summary>Full comparison and decision checks</summary>
            <p className="hint">
              Score = team insight + 12 per new survey − goal-dependent
              supply-interruption penalty − 0.25 per switch. This score is an
              evaluation tool, not a currency. All nine controllers use the same
              starting worlds; candidate policies are frozen during scoring.
            </p>{' '}
            <div className="comparison-scroll">
              <table aria-label="Detailed policy comparison">
                <thead>
                  <tr>
                    <th>Controller</th>
                    <th>Score</th>
                    <th>Insight</th>
                    <th>Surveys</th>
                    <th>Interrupted (s)</th>
                    <th>Switches</th>
                  </tr>
                </thead>
                <tbody>
                  {CONTROLLERS.map((name) => (
                    <tr key={name}>
                      <th>{names[name]}</th>
                      <td>{report.means[name].score.toFixed(2)}</td>
                      <td>{report.means[name].insight.toFixed(2)}</td>
                      <td>{report.means[name].discoveries.toFixed(2)}</td>
                      <td>{report.means[name].interrupted.toFixed(2)}</td>
                      <td>{report.means[name].switches.toFixed(1)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="hint">
              Adoption requires at least 5% more score than both survey-aware
              fixed and established control, no survey loss, at least 95% of
              their insight, at most 2 extra supply-pause seconds, and at most 1
              extra job change. Every ending must stay above protected reserves,
              with no paired score loss greater than 20%. Your current build,
              population and starting supplies must also match the evaluated
              range. Passing is limited evidence, not a promise of optimal play.
            </p>
            <ul className="cannot">
              {report.failures.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
            <p className="hint">
              {job?.learner.experiences} experienced decisions and{' '}
              {job?.learner.generations} completed fitting generations. Exact
              diagnostic evidence is retained with this comparison.
            </p>
          </details>
          <details>
            <summary>Paired results and trade-offs</summary>
            <p className="hint">
              Candidate score minus survey-aware fixed, in matching scenarios:{' '}
              {report.rows
                .map((r) =>
                  (r.outcomes.learned.score - r.outcomes.survey.score).toFixed(
                    2,
                  ),
                )
                .join(', ')}
              .
            </p>
            <p className="hint">
              Mean ending supplies: candidate{' '}
              {report.means.learned.endingNutrients.toFixed(1)} nutrients /{' '}
              {report.means.learned.endingEnergy.toFixed(1)} energy;
              survey-aware fixed{' '}
              {report.means.survey.endingNutrients.toFixed(1)} /{' '}
              {report.means.survey.endingEnergy.toFixed(1)}. Lower stocks can
              delay construction. Basic free exploration earns insight but
              cannot complete habitat surveys.
            </p>
          </details>
        </section>
      )}
      {state.learnedPolicy && (
        <button onClick={() => update(revertPolicy)}>
          Revert learned policy
        </button>
      )}
    </details>
  );
}
