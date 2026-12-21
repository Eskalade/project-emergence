import { destination, routes, type Partner } from '../content/trade';
import { materialName } from './ManufacturingPanel';
import { useState, type ComponentProps } from 'react';
import type { ManufacturingPanel } from './ManufacturingPanel';
import {
  tradePreview,
  sendCaravan,
  partnersServed,
} from '../engine/settlement';

export function TradePanel({
  camp,
  setup,
  river = false,
  update,
}: Pick<
  ComponentProps<typeof ManufacturingPanel>,
  'camp' | 'update' | 'setup'
> & { river?: boolean }) {
  const [choice, setChoice] = useState<Partner>(river ? 'forest' : 'ridge');
  const lane = river ? 'barge' : 'caravan',
    label = river ? 'Barge' : 'Caravan',
    minimum = river ? 2 : 1;
  const job = camp[lane];
  const partner = job ? destination(job) : choice;
  const p = tradePreview(camp, minimum, partner, lane);
  const { route } = p;
  const offer = (loads: number) => {
    const { cost, cargo, after, reason } = tradePreview(
      camp,
      loads,
      partner,
      lane,
    );
    return (
      <button
        disabled={!!reason}
        onClick={() => update((c) => sendCaravan(c, loads, partner, lane))}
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
    <section aria-label={label} className="camp-firing">
      <h3 tabIndex={-1} id={river ? 'job-Barge' : 'job-Trade'}>
        {label}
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
      ) : river && !p.markets ? (
        setup('human.market')
      ) : river && !camp.buildings['human.river_dock'] ? (
        setup('human.river_dock')
      ) : (
        <>
          <p>
            <select
              aria-label={river ? 'Shipping partner' : 'Trading partner'}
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
          {p.markets ? (
            <p className="hint">
              {['New', 'Trusted', 'Preferred'][p.tier]} · {p.delivered} loads
              {p.tier < 2
                ? ' · ' + ((p.tier ? 8 : 3) - p.delivered) + ' to better terms'
                : ''}
              {p.tier > 0
                ? ' · save ' +
                  (route.price - p.price) +
                  ' ' +
                  materialName(route.input) +
                  '/load'
                : ''}
            </p>
          ) : camp.discoveries['human.market_days'] ? (
            setup('human.market')
          ) : (
            <p className="hint">
              {partnersServed(camp)
                ? 'Research Market Days'
                : 'First delivery reveals Market Days'}
            </p>
          )}
          {!river &&
            camp.discoveries['human.market_days'] &&
            !camp.discoveries['human.river_navigation'] && (
              <p className="hint">
                {partnersServed(camp) < 2
                  ? 'Serve a second partner to reveal River Navigation'
                  : 'Research River Navigation for bulk shipping'}
              </p>
            )}
          {p.reserve > 0 && (
            <p className="hint">
              Keep {p.reserve} Food at dispatch · 30s upkeep
            </p>
          )}
          <div className="firing-actions">
            {offer(minimum)}
            {p.max > minimum && offer(p.max)}
          </div>
          {p.reason && <p className="hint">{p.reason}</p>}
        </>
      )}
    </section>
  );
}
