import { destination, routes, type Partner } from '../content/trade';
import { materialName } from './ManufacturingPanel';
import { useState, type ComponentProps } from 'react';
import type { ManufacturingPanel } from './ManufacturingPanel';
import { tradePreview, sendCaravan } from '../engine/settlement';

export function TradePanel({
  camp,
  setup,
  update,
}: Pick<
  ComponentProps<typeof ManufacturingPanel>,
  'camp' | 'update' | 'setup'
>) {
  const [choice, setChoice] = useState<Partner>('ridge');
  const job = camp.caravan;
  const partner = job ? destination(job) : choice;
  const p = tradePreview(camp, 1, partner);
  const { route } = p;
  const offer = (loads: number) => {
    const { cost, cargo, after, reason } = tradePreview(camp, loads, partner);
    return (
      <button
        disabled={!!reason}
        onClick={() => update((c) => sendCaravan(c, loads, partner))}
      >
        {cost} {materialName(route.input)} → {cargo}{' '}
        {materialName(route.output)} ·{' '}
        {after >= 0
          ? Math.floor(after) + ' left'
          : 'short ' + Math.ceil(-after)}
      </button>
    );
  };
  return (
    <section aria-label="Caravan" className="camp-firing">
      <h3 tabIndex={-1} id="job-Trade">
        Caravan
      </h3>
      {job ? (
        <p>
          {route.name} · {job.loads * route.yield} {materialName(route.output)}{' '}
          ·{' '}
          {job.remainingMs
            ? Math.ceil(job.remainingMs / 1000) + 's to arrival'
            : 'Waiting for storage'}
        </p>
      ) : !p.posts ? (
        setup('human.trading_post')
      ) : (
        <>
          <p>
            <select
              aria-label="Trading partner"
              value={partner}
              onChange={(e) => setChoice(e.target.value as Partner)}
            >
              {Object.entries(routes).map(([id, r]) => (
                <option key={id} value={id}>
                  {r.name} · {materialName(r.output)}
                </option>
              ))}
            </select>{' '}
            {p.seconds}s trip · {p.capacity}{' '}
            {p.capacity === 1 ? 'load' : 'loads'} capacity
          </p>
          {p.reserve > 0 && (
            <p className="hint">
              Keep {p.reserve} Food at dispatch · 30s upkeep
            </p>
          )}
          <div className="firing-actions">
            {offer(1)}
            {p.max > 1 && offer(p.max)}
          </div>
          {p.reason && <p className="hint">{p.reason}</p>}
        </>
      )}
    </section>
  );
}
