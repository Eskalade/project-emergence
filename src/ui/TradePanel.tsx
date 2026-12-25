import { MerchantGuild } from './Institutions';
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
  const lane = river ? 'barge' : 'caravan',
    label = river ? 'Barge' : 'Caravan',
    minimum = river ? 2 : 1;
  const job = camp[lane];
  const [fast, setFast] = useState(false);
  const rail =
    !river &&
    !!camp.buildings['human.rail_station'] &&
    !!camp.discoveries['human.fuel_pressing'];
  const express = rail && fast;
  const [choice, setChoice] = useState<Partner>(() =>
    job ? destination(job) : river ? 'forest' : 'ridge',
  );
  const partner = job ? destination(job) : choice;
  const p = tradePreview(camp, minimum, partner, lane, 1, express);
  const { route } = p;
  const batch = tradePreview(camp, minimum, partner, lane, 3, express);
  const offer = (loads: number, trips: 1 | 3 = 1) => {
    const { cost, cargo, after, reason, fuel } = tradePreview(
      camp,
      loads,
      partner,
      lane,
      trips,
      express,
    );
    return (
      <button
        className={trips === 3 ? 'trade-bulk' : ''}
        disabled={!!reason}
        onClick={() =>
          update((c) => sendCaravan(c, loads, partner, lane, trips, express))
        }
      >
        {trips === 3 && <strong>Prepay 3 trips · {p.seconds * 3}s</strong>}
        <span>
          {express && fuel + (fuel === 1 ? ' Briquette + ' : ' Briquettes + ')}
          {cost} {materialName(route.input)} → {cargo}{' '}
          {materialName(route.output)}
        </span>
        <small>
          {after >= 0
            ? Math.floor(after) + ' left'
            : 'short ' + Math.ceil(-after)}
        </small>
      </button>
    );
  };
  return (
    <section aria-label={label} className="trade-card">
      <h3 tabIndex={-1} id={river ? 'job-Barge' : 'job-Trade'}>
        {label}{' '}
        <small>
          {job
            ? route.name
            : p.posts
              ? p.seconds +
                's / trip · ' +
                p.capacity +
                (p.capacity === 1 ? ' load' : ' loads')
              : ''}
        </small>
      </h3>
      {camp.buildings['human.telegraph_office'] ? (
        <small>
          Telegraph · +{25 * camp.buildings['human.telegraph_office']}% dispatch
          speed on new trips
        </small>
      ) : null}
      {!river && !!camp.buildings['human.rail_station'] && (
        <p className="hint">
          Rail freight · {camp.buildings['human.rail_station']}{' '}
          {camp.buildings['human.rail_station'] === 1 ? 'station' : 'stations'}{' '}
          · applies to new trips
        </p>
      )}
      {rail && !job && (
        <label>
          <input
            type="checkbox"
            checked={fast}
            onChange={(e) => setFast(e.target.checked)}
          />{' '}
          Express · double speed for{' '}
          {camp.tradition === 'exchange' ? '1 Briquette' : '2 Briquettes'} per
          trip
        </label>
      )}
      {job ? (
        <>
          <p>
            {job.loads * route.yield} {materialName(route.output)} ·{' '}
            {job.remainingMs
              ? Math.ceil(job.remainingMs / 1000) + 's to arrival'
              : 'Waiting for storage'}
          </p>
          {job.version === 3 && (
            <>
              <progress
                aria-label="Prepaid trips delivered"
                value={3 - job.tripsLeft}
                max={3}
              />
              <small>Prepaid · Trip {4 - job.tripsLeft} of 3</small>
            </>
          )}
        </>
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
            </select>
          </p>
          <MerchantGuild
            camp={camp}
            river={river}
            express={express}
            inspect={setChoice}
          />
          {p.markets ? (
            <div className="trade-standing">
              <strong>{['New', 'Trusted', 'Preferred'][p.tier]}</strong>
              <progress
                aria-label="Merchant standing"
                value={Math.min(8, p.delivered)}
                max={p.tier ? 8 : 3}
              />
              <span>
                {p.tier < 2
                  ? (p.tier ? 8 : 3) -
                    p.delivered +
                    ' to ' +
                    (p.tier ? 'Preferred' : 'Trusted')
                  : p.delivered + ' loads'}
              </span>
            </div>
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
          <div className="trade-offers">
            {offer(minimum)}
            {p.max > minimum && offer(p.max)}
            {p.tier > 0 &&
              !batch.reason &&
              batch.max * 3 > p.max &&
              offer(batch.max, 3)}
          </div>
          {p.tier > 0 && (
            <small>
              Saving {route.price - p.price} {materialName(route.input)} per
              load
            </small>
          )}
          {p.reason && <p className="hint">{p.reason}</p>}
        </>
      )}
    </section>
  );
}
