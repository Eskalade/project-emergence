import type { ComponentProps } from 'react';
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
  const p = tradePreview(camp),
    job = camp.caravan;
  const offer = (loads: number) => {
    const { cost, iron, after, reason } = tradePreview(camp, loads);
    return (
      <button
        disabled={!!reason}
        onClick={() => update((c) => sendCaravan(c, loads))}
      >
        {cost} Food → {iron} Iron ·{' '}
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
          {job.loads * 4} Iron ·{' '}
          {job.remainingMs
            ? Math.ceil(job.remainingMs / 1000) + 's to arrival'
            : 'Waiting for storage'}
        </p>
      ) : !p.posts ? (
        setup('human.trading_post')
      ) : (
        <>
          <p>
            30s trip · {p.posts} {p.posts === 1 ? 'load' : 'loads'} capacity
          </p>
          <p className="hint">Keep {p.reserve} Food at dispatch · 30s upkeep</p>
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
