import { useState } from 'react';
import { routes, type Partner } from '../content/trade';
import type { HumanCamp } from '../engine/campaign';
import { merchant } from '../engine/merchant';
import { outputs, prioritise, schedule, type Focus } from '../engine/authority';
import { services, type Service } from '../engine/grid';
import {
  decide,
  labourTrial,
  minimumFrames,
  type Frame,
  type Goal,
  type Stand,
} from '../engine/forestry';

const fmt = (n: number) => Number(n.toFixed(2));
export function MerchantGuild({
  camp,
  river,
  express,
  inspect,
}: {
  camp: HumanCamp;
  river: boolean;
  express: boolean;
  inspect: (p: Partner) => void;
}) {
  const [open, setOpen] = useState(false);
  const report = open ? merchant(camp, river, express) : undefined;
  const best = report?.choice;
  return (
    <details
      className="institution"
      onToggle={(e) => setOpen(e.currentTarget.open)}
    >
      <summary>Merchant Guild · compare routes</summary>
      {report && (
        <>
          <p>
            <strong>{best ? routes[best.partner].name : 'Hold cargo'}</strong> ·
            {report.fixed?.partner === best?.partner
              ? 'Matches current demand'
              : 'Current demand alone favours ' +
                (report.fixed ? routes[report.fixed.partner].name : 'waiting')}
          </p>
          {best && (
            <p>
              {best.cost} {routes[best.partner].input}
              {best.fuel ? ' + ' + best.fuel + ' briquettes' : ''} →{' '}
              {best.cargo} {routes[best.partner].output} in {best.seconds}s
            </p>
          )}
          {report.ranked.map((r) => (
            <p key={r.partner}>
              {routes[r.partner].name} · {fmt(r.score)} ·{' '}
              {r.needed ? r.n + ' matching trials' : 'no deficit'}
            </p>
          ))}
          {!report.ranked.some((r) => r.needed) && (
            <p>
              Track a stock goal or set a workshop target to flag shortages.
            </p>
          )}
          {!report.ranked.length && (
            <p>
              No safe quote. Check reserves, storage and available partners.
            </p>
          )}
          {best && (
            <button onClick={() => inspect(best.partner)}>
              Inspect {routes[best.partner].name}
            </button>
          )}
          <small>
            Advice only · {river ? 'Two loads' : 'One load'}. Replays recent
            shortages at today’s prices. Scores favour cargo still needed on
            arrival. Rapid changes made this less reliable than current demand
            in testing.
          </small>
        </>
      )}
    </details>
  );
}
type Change = (change: (c: HumanCamp) => HumanCamp) => void;
export function EnergyAuthority({
  camp,
  update,
}: {
  camp: HumanCamp;
  update: Change;
}) {
  const [focus, setFocus] = useState<Focus>('knowledge');
  const [trial, setTrial] = useState<ReturnType<typeof schedule>>();
  const [undo, setUndo] = useState<{ before: Service[]; after: Service[] }>();
  const [message, setMessage] = useState('');
  const best = trial?.best;
  const priority = camp.grid?.priority ?? [];
  if (priority.length < 2) return null;
  return (
    <details className="institution">
      <summary>Energy Authority · forecast 30s</summary>
      <div className="firing-actions">
        <select
          aria-label="Power objective"
          value={focus}
          onChange={(e) => {
            setFocus(e.target.value as Focus);
            setTrial(undefined);
            setMessage('');
          }}
        >
          {Object.entries(outputs).map(([id, label]) => (
            <option key={id} value={id}>
              {label}
            </option>
          ))}
        </select>
        <button
          onClick={() => {
            setTrial(schedule(camp, focus));
            setMessage('');
          }}
        >
          Compare priorities
        </button>
      </div>
      {trial && (
        <>
          <p>
            {Math.floor(camp.simulationSeconds - trial.at)}s ago ·{' '}
            {outputs[focus]} {fmt(trial.current[focus])}{' '}
            {best && (
              <>
                → <strong>{fmt(best.result[focus])}</strong>
              </>
            )}
          </p>
          {priority !== trial.priorities && <p>Grid changed. Compare again.</p>}
          <details>
            <summary>All tested orders</summary>
            {trial.alternatives.map((a) => (
              <p key={a.id + String(a.cooling)}>
                {a.cooling ? 'Cooling → ' : ''}
                {services[a.id].name} {a.cooling ? '' : 'first'} ·{' '}
                {fmt(a.result[focus])} · {a.reason || 'Improves output'}
              </p>
            ))}
          </details>
          {best ? (
            <>
              <p>
                Brownout {fmt(trial.current.short)}s → {fmt(best.result.short)}s
                · Fuel {fmt(trial.current.burn)} → {fmt(best.result.burn)}
              </p>
              <p>
                {(Object.keys(outputs) as Focus[])
                  .filter(
                    (k) =>
                      k !== focus && trial.current[k] > best.result[k] + 0.01,
                  )
                  .map(
                    (k) =>
                      outputs[k] +
                      ' −' +
                      fmt(trial.current[k] - best.result[k]),
                  )
                  .join(' · ')}
              </p>
              <button
                disabled={priority !== trial.priorities}
                onClick={() =>
                  update((c) => {
                    const next =
                      c.grid?.priority === trial.priorities
                        ? prioritise(c, focus, best.id, best.priority)
                        : c;
                    if (next !== c)
                      setUndo({
                        before: c.grid!.priority,
                        after: next.grid!.priority,
                      });
                    setMessage(
                      next === c
                        ? 'Conditions changed. Compare again.'
                        : 'Priority changed. Other services may receive less power.',
                    );
                    setTrial(undefined);
                    return next;
                  })
                }
              >
                Prioritise {best.cooling ? 'Cooling → ' : ''}
                {services[best.id].name}
              </button>
            </>
          ) : (
            <p>Keep current order.</p>
          )}
          <small>
            Existing loads and paid jobs only. Protects food and Fab supply
            without extra fuel. No new orders, arrivals of cargo or events.
          </small>
        </>
      )}
      {message && <p>{message}</p>}
      {undo && priority === undo.after && (
        <button
          onClick={() => {
            update((c) =>
              c.grid?.priority === undo.after
                ? { ...c, grid: { ...c.grid, priority: undo.before } }
                : c,
            );
            setUndo(undefined);
            setMessage('');
            setTrial(undefined);
          }}
        >
          Restore previous priority
        </button>
      )}
    </details>
  );
}
export function LabourTrial({
  goal,
  frames,
  stand,
}: {
  goal: Goal;
  frames: Frame[];
  stand: Stand;
}) {
  const [trial, setTrial] = useState<ReturnType<typeof labourTrial>>();
  const cut = trial && decide(stand, goal, trial.constrained);
  const remaining = minimumFrames + 10 - frames.length;
  return (
    <details className="institution">
      <summary>Forestry · competing labour</summary>
      {remaining > 0 ? (
        <p>Record {remaining * 6}s more for a separate test minute.</p>
      ) : (
        <button onClick={() => setTrial(labourTrial(goal, frames))}>
          Test a worker shortage
        </button>
      )}
      {trial && (
        <>
          <p>
            Backup advice now · {cut ? 'Cut ' + 20 * cut + ' Wood' : 'Rest'}
          </p>
          <p>
            {trial.busy.constrained.short === trial.busy.regular.short
              ? 'Same shortage time'
              : Math.abs(
                  trial.busy.constrained.short - trial.busy.regular.short,
                ) +
                's ' +
                (trial.busy.constrained.short < trial.busy.regular.short
                  ? 'less'
                  : 'more') +
                ' shortage'}{' '}
            vs village with fewer hands ·{' '}
            {fmt(trial.busy.constrained.output - trial.busy.regular.output)}{' '}
            Wood difference
          </p>
          {(['normal', 'busy'] as const).map((id) => (
            <div key={id}>
              <strong>{id === 'busy' ? 'Fewer hands' : 'Recorded crew'}</strong>
              {(['fixed', 'regular', 'constrained'] as const).map((k, i) => {
                const r = trial[id][k];
                return (
                  <p key={k}>
                    {['Fixed', 'Village', 'Backup'][i]} · {fmt(r.output)} Wood ·{' '}
                    {r.short}s short · {r.switches} changes ({r.forced} forced)
                  </p>
                );
              })}
            </div>
          ))}
          <small>
            Train on earlier history. Replay the last minute five times, then
            reserve a worker during busy shifts and every fifth window. Forced
            stops still count. This preview leaves your policy unchanged.
          </small>
        </>
      )}
    </details>
  );
}
