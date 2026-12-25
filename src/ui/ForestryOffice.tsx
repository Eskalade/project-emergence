import { LabourTrial } from './Institutions';
import { useMemo } from 'react';
import type { HumanCamp } from '../engine/campaign';
import {
  goals,
  decide,
  forecast,
  fit,
  compare,
  finalWorld,
  fitHistory,
  personalWorld,
  labourWorld,
  minimumFrames,
  type Goal,
  type Cut,
} from '../engine/forestry';
import {
  canOpenOffice,
  openOffice,
  readStand,
  setForestry,
  saveAdvice,
} from '../engine/settlement';
const action = (cut: Cut) => (cut ? 'Cut ' + 20 * cut + ' Wood' : 'Rest');
const objectives = {
  Yield: 'Balance usable Wood with time left undisturbed.',
  Reserve: 'Keep at least 50 Wood in store.',
  Fuel: 'Avoid interruptions to fuel and orders.',
};
export function ForestryOffice({
  camp,
  update,
}: {
  camp: HumanCamp;
  update: (fn: (c: HumanCamp) => HumanCamp) => void;
}) {
  const office = camp.forestry,
    goal = office?.goal ?? 'Yield',
    model = office?.models[goal];
  const trained = office?.trainedAt?.[goal];
  const ledger = office?.ledger;
  const count = ledger?.count ?? 0;
  const frames = ledger?.frames ?? [];
  const remaining = Math.max(0, minimumFrames - count + (trained ?? 0));
  const report = useMemo(
    () =>
      model ? compare(goal, model, trained ? personalWorld : finalWorld) : null,
    [goal, model, trained],
  );
  const stress = useMemo(
    () => (model && trained ? compare(goal, model, labourWorld, true) : null),
    [goal, model, trained],
  );
  if (!office)
    return (
      <button
        disabled={!canOpenOffice(camp)}
        onClick={() => update(openOffice)}
      >
        Open Forestry Office · 20 Wood · 16 Knowledge
      </button>
    );
  const stand = readStand(camp);
  const lost = stand.growth * stand.penalty;
  const blocked = camp.woodland
    ? camp.woodland.stored
      ? 'Regrowing · ' + Math.ceil(camp.woodland.regrowLeft) + 's'
      : camp.woodland.workLeft
        ? 'Harvest underway'
        : 'Waiting for storage'
    : !stand.crew
      ? 'Needs food and spare hands'
      : stand.cap - stand.wood < 10
        ? 'Store nearly full'
        : lost * 24 >= 20
          ? 'Regrowth would cost the harvest'
          : null;
  const fixed = decide(stand, goal);
  const band = forecast(stand).band + (lost >= 0.3 ? 3 : 0);
  return (
    <section aria-label="Forestry Office" className="forest-office">
      <h4>Forestry Office · {office.fixed ? 'Fixed' : 'Manual'}</h4>
      <div className="firing-actions">
        <select
          aria-label="Forestry objective"
          value={goal}
          onChange={(e) => {
            const g = e.target.value as Goal;
            update((c) => setForestry(c, g, false));
          }}
        >
          {goals.map((g) => (
            <option key={g}>{g}</option>
          ))}
        </select>
        <button
          onClick={() => update((c) => setForestry(c, goal, !office.fixed))}
        >
          {office.fixed ? 'Take manual control' : 'Enable fixed'}
        </button>
      </div>
      <p>{objectives[goal]}</p>
      <p className="hint">
        Fixed · {blocked ?? action(fixed)} · checks every 6s
      </p>
      <p className="hint">
        Fuel {stand.fuel.toFixed(1)} Wood/s ·{' '}
        {stand.recent ? 'recent shortage · ' : ''}changing goals pauses
        automation. Started cuts finish.
      </p>
      <p className="hint">
        Local record · {frames.length * 6}s ·{' '}
        {Math.round(frames.reduce((n, f) => n + f.order, 0))} Wood spent outside
        fuel · {Math.round(frames.reduce((n, f) => n + f.busy * 6, 0))}s on
        other jobs
      </p>
      <LabourTrial key={goal} goal={goal} stand={stand} frames={frames} />
      {remaining ? (
        <p>
          {trained ? 'Retrain' : 'Learn from this village'} in {remaining * 6}s
          of play
        </p>
      ) : (
        <button
          onClick={() => {
            const { targets } = fitHistory(goal, frames);
            update((c) => saveAdvice(c, goal, targets, count));
          }}
        >
          {trained ? 'Retrain' : 'Train'} {goal} from village history
        </button>
      )}
      {!report || !model ? (
        remaining ? (
          <button
            onClick={() => {
              const { targets } = fit(goal);
              update((c) => saveAdvice(c, goal, targets));
            }}
          >
            Train {goal} · 48 practice seasons
          </button>
        ) : null
      ) : (
        <>
          <p>
            {trained ? 'Village' : 'Practice'} ·{' '}
            <strong>
              Advice · {blocked ?? action(decide(stand, goal, model))}
            </strong>
            {!blocked &&
              ' · ' +
                forecast(stand).atCut.toFixed(1) +
                ' Wood before a full cut lands'}
          </p>
          <details>
            <summary>Trial results · advice only</summary>
            <p>
              {((report.learned.score / report.fixed.score - 1) * 100).toFixed(
                1,
              )}
              % vs fixed ·{' '}
              {report.reasons.join(' · ') || 'Standard checks passed'}
            </p>
            <p>12 simulated 5-minute seasons · averages</p>
            <table>
              <thead>
                <tr>
                  <th>Policy</th>
                  <th>Score</th>
                  <th>Wood</th>
                  <th>Short</th>
                </tr>
              </thead>
              <tbody>
                {(['manual', 'fixed', 'base', 'learned'] as const).map((k) => (
                  <tr key={k}>
                    <th>
                      {
                        {
                          manual: 'Manual',
                          fixed: 'Fixed',
                          base: 'Untrained',
                          learned: 'Learned',
                        }[k]
                      }
                    </th>
                    <td>{report[k].score.toFixed(1)}</td>
                    <td>{report[k].output.toFixed(1)}</td>
                    <td>{report[k].short.toFixed(1)}s</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p>
              Ready time · fixed {report.fixed.ready.toFixed(0)}s / learned{' '}
              {report.learned.ready.toFixed(0)}s
            </p>
            <p>
              Switches · fixed {report.fixed.switches.toFixed(1)} / learned{' '}
              {report.learned.switches.toFixed(1)}
            </p>
            {stress && (
              <details>
                <summary>
                  Competing jobs ·{' '}
                  {stress.reasons.length ? 'checks failed' : 'checks passed'}
                </summary>
                <p>{stress.reasons.join(' · ') || 'Passed this suite'}</p>
                <p>
                  12 more trials · fixed / learned · score{' '}
                  {stress.fixed.score.toFixed(1)} /{' '}
                  {stress.learned.score.toFixed(1)} · switches{' '}
                  {stress.fixed.switches.toFixed(1)} /{' '}
                  {stress.learned.switches.toFixed(1)} (manual{' '}
                  {stress.manual.switches.toFixed(1)}) · short{' '}
                  {stress.fixed.short.toFixed(1)}s /{' '}
                  {stress.learned.short.toFixed(1)}s
                </p>
                <p>
                  Other work gets first pick of spare hands. Training replays
                  the last {Math.min(trained ?? 0, 150) * 6}s at fit time
                  alongside practice seasons.
                </p>
              </details>
            )}
            <p>
              Manual checks every 30s below 55 Wood. Short counts unmet demand.
              Practice uses simulated orders, no village resources.
            </p>
            <details>
              <summary>How the policy decides</summary>
              <p>Learned triggers · growing / steady / stressed</p>
              <p>
                Light regrowth cost · {model.slice(0, 3).join(' / ')}
                <br />
                Heavy · {model.slice(3, 6).join(' / ')}
                <br />
                Continue cutting · +{model[6]}
              </p>
              {!blocked && (
                <p>
                  Current trigger · {model[band]} Wood before adjustments. A cut
                  also needs room and a net gain.
                </p>
              )}
            </details>
          </details>
        </>
      )}
    </section>
  );
}
