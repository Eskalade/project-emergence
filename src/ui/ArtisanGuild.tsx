import { activeOrders } from '../engine/lines';
import { useEffect, useRef, useState } from 'react';
import { budget, delegate, takeOver } from '../engine/delegation';
import { mandate, type HumanCamp } from '../engine/campaign';
import { guildWorld, legal, type Report } from '../engine/guild';
import { orderTerms, recipes, type Product } from '../content/manufacturing';
import { manufacturingPreview } from '../engine/settlement';

const fmt = (n: number) => Number(n.toFixed(1));
function Schedule({ path }: { path: Report['path'] }) {
  return (
    <>
      {path
        .slice(0, 8)
        .map(
          (m) =>
            recipes[m.product].name +
            ' ×' +
            m.batches +
            (m.robotic ? ' (robot)' : m.powered ? ' ⚡' : ''),
        )
        .join(' → ')}
      {path.length > 8 && (
        <details>
          <summary>Remaining {path.length - 8} orders</summary>
          <Schedule path={path.slice(8)} />
        </details>
      )}
      {path.some((m) => m.powered) && <small> · ⚡ powered</small>}
    </>
  );
}
function finding(
  learned: Report['rows'][number],
  fixed: Report['rows'][number],
) {
  if (learned.done < 24) return 'Some trials missed the deadline.';
  if (learned.time >= fixed.time - 0.1)
    return Math.abs(learned.time - fixed.time) <= 0.1
      ? 'Matched the fastest fixed time.'
      : 'Fixed schedule finished sooner.';
  if (learned.power > fixed.power)
    return 'The faster schedule costs more power.';
  if (learned.shortages > fixed.shortages || learned.idle > fixed.idle + 0.01)
    return 'The faster schedule risks more waiting.';
  return 'The current stock cannot finish this plan.';
}
const strategyNotes: Record<Report['winner'], string> = {
  Untrained: 'Comparison only.',
  Rotation: 'Cycle through needed goods in workshop order.',
  'Lowest stock': 'Start with the smallest share of its target or storage.',
  Dependencies: 'Make upstream materials before finished goods.',
  Objective: 'Try the project output first, then work back through its inputs.',
  'Setup aware': 'Make inputs first. Share setup when a bulk run saves time.',
  'Bank power': 'Keep mechanical power for final goods.',
  'Bulk plan': 'Prepare extra inputs if five batches can finish sooner.',
  'Manual singles': 'Make one batch at a time, starting near the goal.',
};
function Comparison({ report }: { report: Report }) {
  const learned = report.rows.at(-1)!;
  const fixed = report.rows.find((r) => r.name === report.winner)!;
  const diff = report.learnedPath.findIndex((m, i) => {
    const f = report.fixedPath[i];
    return (
      !f ||
      m.product !== f.product ||
      m.batches !== f.batches ||
      m.powered !== f.powered ||
      m.robotic !== f.robotic
    );
  });
  const move = report.learnedPath[diff],
    other = report.fixedPath[diff];
  const delta = fmt(learned.time - fixed.time);
  const power = (m: Report['path'][number]) =>
    orderTerms(m.product, m.batches, m.powered, m.robotic).power;
  const saved = move && other ? power(other) - power(move) : 0;
  return (
    <details>
      <summary>Why this plan?</summary>
      <p>
        {delta === 0
          ? 'Same average time'
          : Math.abs(delta) + 's ' + (delta < 0 ? 'faster' : 'slower')}{' '}
        for the Guild vs {fixed.name}. Power {fmt(learned.power)} vs{' '}
        {fmt(fixed.power)} · Switches {fmt(learned.changes)} vs{' '}
        {fmt(fixed.changes)} · Idle {fmt(learned.idle)}s vs {fmt(fixed.idle)}s.
      </p>
      {move && other ? (
        <p>
          Order {diff + 1} · Guild <Schedule path={[move]} /> vs {fixed.name}{' '}
          <Schedule path={[other]} />.
        </p>
      ) : (
        <p>The two schedules share their opening orders.</p>
      )}
      {saved !== 0 && (
        <p>
          At this step the Guild {saved > 0 ? 'keeps' : 'spends'}{' '}
          {Math.abs(saved)}{' '}
          {saved > 0
            ? 'more mechanical power for later orders.'
            : 'extra mechanical power to speed up production.'}
        </p>
      )}
      <p>
        The Guild scores the whole chain. Earlier finishes earn more. Waiting,
        surplus and switching cost points.
      </p>
      <p>
        Advice only · In 96 fresh projects it used more power and changed
        products more often. Its worst delay was 17.3s.
      </p>
    </details>
  );
}
export function ArtisanGuild({
  update,
  camp,
  inspect,
}: {
  update: (change: (c: HumanCamp) => HumanCamp) => void;
  camp: HumanCamp;
  inspect: (p: Product, b: 1 | 5) => void;
}) {
  const worker = useRef<Worker | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [report, setReport] = useState<Report>();
  useEffect(() => {
    function cancel() {
      worker.current?.terminate();
      worker.current = null;
      setBusy(false);
    }
    document.addEventListener('visibilitychange', cancel);
    return () => {
      worker.current?.terminate();
      document.removeEventListener('visibilitychange', cancel);
    };
  }, []);
  const ready =
    !camp[mandate] &&
    !activeOrders(camp).length &&
    !!camp.objective &&
    !camp.workshop?.paused &&
    !camp.workshop?.queue.length;
  function fit() {
    if (document.hidden || busy) return;
    setReport(undefined);
    setFailed(false);
    setBusy(true);
    let w: Worker;
    try {
      w = new Worker(new URL('../engine/guild.worker.ts', import.meta.url), {
        type: 'module',
      });
    } catch {
      setFailed(true);
      setBusy(false);
      return;
    }
    worker.current = w;
    function finish(result?: Report) {
      if (worker.current !== w) return;
      setFailed(!result);
      setReport(result);
      setBusy(false);
      w.terminate();
      worker.current = null;
    }
    w.onmessage = (e: MessageEvent<Report | undefined>) => finish(e.data);
    w.onerror = () => finish();
    w.postMessage(camp);
  }
  const learned = report?.rows.at(-1);
  const fixed = report?.rows.find((r) => r.name === report.winner);
  const move = report?.first;
  const grant = camp[mandate];
  if (grant)
    return (
      <section className="guild" aria-label="Delegated workshop">
        <strong>{grant.name} · Fixed</strong>
        <div>
          {grant.remaining.length ? (
            <Schedule path={grant.remaining} />
          ) : (
            'Final paid order in progress'
          )}
        </div>
        <p>Stock targets resume when this ends. Paid work continues.</p>
        <button onClick={() => update(takeOver)}>Stop delegation</button>
      </section>
    );
  return (
    <details className="guild">
      <summary>Artisan Guild · rehearse a goal</summary>
      <p>
        {!camp.objective
          ? 'Track a manufacturing goal to begin.'
          : !ready
            ? 'Resume the workshop and finish paid and queued work.'
            : 'Rehearse the next order without spending.'}
      </p>
      <button disabled={!ready || busy} onClick={fit}>
        {busy ? 'Training…' : report ? 'Run again' : 'Train Guild'}
      </button>
      {failed && (
        <p>
          Check the goal, supplies, queue and crew. Run a new rehearsal if the
          plan changed.
        </p>
      )}
      {report && learned && fixed && (
        <>
          <h4>
            {report.goal} · {report.ahead ? 'Guild leads' : 'Keep fixed rules'}
          </h4>
          <p>
            Guild {fmt(learned.time)}s · {fixed.name} {fmt(fixed.time)}s ·{' '}
            {report.history} past snapshots ·{' '}
            {Math.floor(camp.simulationSeconds - report.at)}s ago
          </p>
          {!report.ahead && <p>{finding(learned, fixed)}</p>}
          <Comparison report={report} />
          {move && report.done ? (
            <>
              <div>
                {report.ahead ? 'Guild' : 'Fixed'} plan ·{' '}
                <Schedule path={report.path} />
              </div>
              {!move.robotic && (
                <button
                  disabled={!ready}
                  onClick={() => {
                    const world = guildWorld(camp);
                    if (
                      !world ||
                      !legal(world, move.product, move.batches, move.powered) ||
                      manufacturingPreview(
                        camp,
                        move.product,
                        move.batches,
                        move.powered,
                      ).reason
                    ) {
                      setReport(undefined);
                      setFailed(true);
                      return;
                    }
                    inspect(move.product, move.batches);
                  }}
                >
                  Inspect {move.powered ? 'powered ' : ''}
                  {recipes[move.product].name} ×{move.batches}
                </button>
              )}
            </>
          ) : (
            <p>Check missing inputs, storage and reserves before scheduling.</p>
          )}
          {report.objective?.kind === 'stock' && report.fixedReady && (
            <details className="delegate-review">
              <summary>Review fixed delegation · {report.winner}</summary>
              <p>
                {strategyNotes[report.winner]} Guild advice failed the wider
                safety test.
              </p>
              <Schedule path={report.fixedPath} />
              <p>Maximum inputs including goods made along the way</p>
              <strong>
                {budget(report.fixedPath)
                  .map(
                    ([id, n]) =>
                      n + ' ' + id.replace(/([A-Z])/g, ' $1').toLowerCase(),
                  )
                  .join(' · ')}
              </strong>
              <p>
                One goal · 300 active seconds. Blocked starts, reload, manual
                orders, rule edits or goal changes end delegation. Stock targets
                then resume. Paid work continues.
              </p>
              <button
                disabled={!ready}
                onClick={() => {
                  update((c) => {
                    const next = delegate(c, report);
                    if (next === c) setFailed(true);
                    return next;
                  });
                  setReport(undefined);
                }}
              >
                Delegate {report.fixedPath.length} fixed{' '}
                {report.fixedPath.length === 1 ? 'order' : 'orders'}
              </button>
            </details>
          )}
          <details>
            <summary>Compare 24 trials · 300s limit</summary>
            <p>
              One line, current staff, variable speeds. Half include a 15s pause
              and slower supplies. Unfinished goals cost 300s. Static grid, no
              new purchases or events.
            </p>
            {!report.ahead && report.learnedPath.length > 0 && (
              <details>
                <summary>Learned alternative</summary>
                <Schedule path={report.learnedPath} />
              </details>
            )}
            {report.rows.map((row) => (
              <details key={row.name}>
                <summary>
                  {row.name} · {fmt(row.time)}s · {row.done}/24
                </summary>
                <p>
                  {fmt(row.idle)}s idle · {fmt(row.shortages)} waits ·{' '}
                  {fmt(row.changes)} switches · {fmt(row.power)} power ·{' '}
                  {fmt(row.waste)} extra batches
                </p>
              </details>
            ))}
          </details>
        </>
      )}
    </details>
  );
}
