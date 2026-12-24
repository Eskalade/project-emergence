import { activeOrders } from '../engine/lines';
import { useEffect, useRef, useState } from 'react';
import type { HumanCamp } from '../engine/campaign';
import { guildWorld, legal, type Report } from '../engine/guild';
import { recipes, type Product } from '../content/manufacturing';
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
export function ArtisanGuild({
  camp,
  inspect,
}: {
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
          Needs an idle workshop, an unfinished manufacturing goal and available
          operators.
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
