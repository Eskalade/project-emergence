import { useState, type ComponentProps } from 'react';
import { observations, sampleSeconds, type Signal } from '../engine/memory';
import { economicSample, productAvailable } from '../engine/settlement';
import { recipes } from '../content/manufacturing';
import { campJobs, type CampResource } from '../content/settlement';
import { isProduct, materialName } from './ManufacturingPanel';
import type { ObjectivePanel } from './ObjectivePanel';

type Props = Pick<
  ComponentProps<typeof ObjectivePanel>,
  'camp' | 'jump' | 'openJob' | 'showProduct'
>;
const fmt = (n: number) => Number(n.toFixed(2)).toLocaleString('en-US');
const rate = (n: number) => (n > 0 ? '+' : '') + fmt(n) + '/s';
const label = (s: Signal) => {
  if (typeof s === 'string')
    return {
      food: 'Food deficit',
      wood: 'Wood draining',
      power: 'Grid shortfall',
      housing: 'Housing full',
      queue: 'Queue paused',
      knowledge: 'Knowledge stalled',
    }[s];
  return (
    recipes[s.product].name +
    ' · ' +
    {
      goal: 'goal needs an order',
      hands: 'no worker',
      robots: 'no robot',
      storage: 'storage limit',
      reserve: 'reserve protected',
      input: 'needs ' + (s.input ? materialName(s.input) : ''),
    }[s.block]
  );
};
export function EconomicMemory({ camp, jump, openJob, showProduct }: Props) {
  const [open, setOpen] = useState(false);
  const [tracked, track] = useState<CampResource>('food');
  const samples = camp.memory?.samples ?? [],
    latest = samples.at(-1);
  const live = economicSample(camp);
  const rows = observations(samples, live);
  const priority = (s: Signal) =>
    s === 'food' || s === 'power'
      ? 0
      : typeof s !== 'string' && s.block === 'goal'
        ? 1
        : s === 'housing' ||
            s === 'queue' ||
            (typeof s !== 'string' && s.block === 'reserve')
          ? 3
          : 2;
  const current = rows
    .filter((r) => r.current)
    .sort((a, b) => priority(a.signal) - priority(b.signal));
  const resolved = rows.filter((r) => !r.current);
  const stocks = Object.keys(live.stock) as CampResource[];
  const choices = Array.from(
    new Set<CampResource>([
      'food',
      'wood',
      'knowledge',
      tracked,
      ...stocks,
      ...samples.flatMap((s) => Object.keys(s.stock) as CampResource[]),
    ]),
  );
  const values = [...samples, live].map((s) => s.stock[tracked] ?? 0);
  const peak = Math.max(1, ...values);
  const deliveries = camp.memory?.deliveries ?? [];
  const [mark, setMark] = useState<typeof live>();
  const base = mark && mark.at <= live.at ? mark : undefined;
  const elapsed = base ? Math.floor(live.at - base.at) : 0;
  const signed = (n: number) => (n > 0 ? '+' : '') + fmt(n);
  const span = live.at - (samples[0]?.at ?? live.at);
  const points = [...samples, live];
  const [more, setMore] = useState(false);
  function action(s: Signal): [string, () => void] {
    if (s === 'food' || s === 'wood' || s === 'knowledge')
      return ['Staffing', () => jump('People')];
    if (s === 'housing')
      return ['Housing', () => jump('City', 'human.shelter')];
    if (s === 'power') return ['Power', () => jump('Industry', 'grid')];
    if (s === 'queue') return ['Workshop', () => openJob('Manufacturing')];
    if (s.block === 'goal')
      return productAvailable(camp, s.product)
        ? ['Workshop', () => showProduct(s.product)]
        : ['Research', () => jump('Research')];
    if (s.block === 'hands') return ['Staffing', () => jump('People')];
    if (s.block === 'storage')
      return camp.discoveries['human.food_storage']
        ? ['Storeyard', () => jump('City', 'human.storeyard')]
        : ['Storage', () => jump('Research')];
    if (s.block === 'reserve') return ['Targets', () => jump('Policies')];
    const k = s.input;
    if (k === 'charcoal' && !camp.buildings['human.char_kiln'])
      return camp.discoveries['human.charcoal']
        ? ['Build kiln', () => jump('City', 'human.char_kiln')]
        : ['Research', () => jump('Research')];
    if (k === 'charcoal' && camp.buildings['human.char_kiln'])
      return ['Char Kiln', () => openJob('Charcoal')];
    if (k?.endsWith('Power')) return ['Power', () => openJob(k)];
    if (k && isProduct(k) && productAvailable(camp, k))
      return ['Make ' + materialName(k), () => showProduct(k)];
    if (k && ['wood', 'food', 'knowledge', 'stone'].includes(k))
      return ['Staffing', () => jump('People')];
    return ['Workshop', () => showProduct(s.product)];
  }
  const summary = current.find(
    (r) =>
      r.signal === 'food' ||
      r.signal === 'power' ||
      (r.hits >= 2 &&
        r.signal !== 'housing' &&
        r.signal !== 'queue' &&
        (typeof r.signal === 'string' || r.signal.block !== 'reserve')),
  );
  return (
    <details
      className="economy-memory"
      onToggle={(e) => setOpen(e.currentTarget.open)}
    >
      <summary>
        Memory · {summary ? label(summary.signal) : samples.length + ' samples'}
      </summary>
      {open && (
        <>
          <p className="hint">
            Every {sampleSeconds}s of play · {samples.length} samples · saved
            locally
          </p>
          <div className="memory-grid">
            <section aria-label="Economic findings">
              <h4>
                Now · {live.free} unassigned · {live.queue.length} queued
              </h4>
              {current.length === 0 && <p>No current bottlenecks detected.</p>}
              {(more ? current : current.slice(0, 3)).map((r) => {
                const [title, go] = action(r.signal);
                const detail =
                  r.signal === 'food'
                    ? rate(live.foodNet)
                    : r.signal === 'power'
                      ? rate(-live.short)
                      : r.signal === 'wood'
                        ? rate(live.rates.wood ?? 0)
                        : r.signal === 'housing'
                          ? live.population + '/' + live.housing
                          : '';
                return (
                  <div className="memory-item" key={label(r.signal)}>
                    <span>
                      {label(r.signal)} {detail}
                      {typeof r.signal !== 'string' &&
                        r.signal.block === 'goal' && (
                          <small>
                            Short {fmt(live.gaps[r.signal.product] ?? 0)} ·{' '}
                            {productAvailable(camp, r.signal.product) &&
                            camp.buildings[recipes[r.signal.product].facility]
                              ? 'Queue a batch for priority'
                              : 'Check the recipe requirements'}
                          </small>
                        )}
                      <small>
                        {r.hits
                          ? r.hits +
                            '/' +
                            samples.length +
                            ' samples' +
                            (r.runs > 1 ? ' · ' + r.runs + ' episodes' : '')
                          : 'New since last sample'}
                      </small>
                    </span>
                    <button
                      onClick={(e) => {
                        e.currentTarget.closest('details')!.open = false;
                        go();
                      }}
                    >
                      {title} →
                    </button>
                  </div>
                );
              })}
              {current.length > 3 && (
                <button onClick={() => setMore(!more)}>
                  {more
                    ? 'Show fewer'
                    : 'Show ' + (current.length - 3) + ' more'}
                </button>
              )}
              {!!resolved.length && (
                <details>
                  <summary>Cleared · {resolved.length}</summary>
                  {resolved.map((r) => (
                    <p key={label(r.signal)}>
                      {label(r.signal)} · {r.hits} samples · last seen{' '}
                      {Math.floor(live.at - samples[r.last]!.at)}s ago
                    </p>
                  ))}
                </details>
              )}
            </section>
            <section aria-label="Stock history">
              <h4>Stock history</h4>
              <select
                aria-label="History resource"
                value={tracked}
                onChange={(e) => track(e.target.value as CampResource)}
              >
                {choices.map((k) => (
                  <option key={k} value={k}>
                    {materialName(k)}
                  </option>
                ))}
              </select>
              <b>
                {' '}
                {fmt(live.stock[tracked] ?? 0)} /{' '}
                {fmt(live.capacity[tracked] ?? 0)}
              </b>
              <svg
                viewBox="0 0 300 58"
                role="img"
                aria-label={materialName(tracked) + ' stock over time'}
              >
                <path d="M0 55H300 M0 29H300" stroke="var(--border-soft)" />
                <polyline
                  points={values
                    .map((v, i) =>
                      [
                        2 +
                          ((points[i]!.at - points[0]!.at) * 296) / (span || 1),
                        55 - (v / peak) * 51,
                      ].join(','),
                    )
                    .join(' ')}
                  fill="none"
                  stroke="var(--accent)"
                  strokeWidth="2"
                />
              </svg>
              <p>
                {latest
                  ? Math.floor(span) +
                    's ago · ' +
                    fmt(values[0]!) +
                    ' · low ' +
                    fmt(Math.min(...values)) +
                    ' · high ' +
                    fmt(Math.max(...values))
                  : 'Waiting for first sample'}
              </p>
              <p>
                Net Food {rate(live.foodNet)} · Grid {fmt(live.generation)} in /{' '}
                {fmt(live.draw)} out per s
              </p>
              {!!live.gaps[tracked] && (
                <p>Goal short {fmt(live.gaps[tracked]!)}</p>
              )}
              {isProduct(tracked) && !!live.targets[tracked] && (
                <p>Target {live.targets[tracked]}</p>
              )}
            </section>
          </div>
          <section className="memory-compare" aria-label="Compare changes">
            <button onClick={() => setMark(base ? undefined : live)}>
              {base ? 'End comparison' : 'Compare from now'}
            </button>
            {base ? (
              <>
                <span>
                  Since {elapsed}s ago · {materialName(tracked)}{' '}
                  {signed(
                    (live.stock[tracked] ?? 0) - (base.stock[tracked] ?? 0),
                  )}{' '}
                  · Food balance {signed(live.foodNet - base.foodNet)}/s · Grid
                  draw {signed(live.draw - base.draw)}/s
                </span>
                {campJobs
                  .filter((j) => base.workers[j.id] !== live.workers[j.id])
                  .map((j) => (
                    <small key={j.id}>
                      {j.name} {signed(live.workers[j.id] - base.workers[j.id])}
                    </small>
                  ))}
              </>
            ) : (
              <small>
                Try a staffing or production change, then check the difference
                here. Resets on reload.
              </small>
            )}
          </section>
          {!!deliveries.length && (
            <details>
              <summary>Recent deliveries · {deliveries.length}</summary>
              {deliveries
                .slice()
                .reverse()
                .map((d, i) => (
                  <p key={i}>
                    {d.batches * recipes[d.product].yield}{' '}
                    {materialName(d.product)} · {fmt(d.seconds)}s
                    {d.robotic ? ' · robotic' : ''}
                    {d.mechanical
                      ? ' · ' + d.mechanical + ' Mechanical Power'
                      : ''}
                    {d.power ? ' · ' + d.power + ' Electrical Power' : ''} ·{' '}
                    {Math.floor(live.at - d.at)}s ago
                  </p>
                ))}
            </details>
          )}
        </>
      )}
    </details>
  );
}
