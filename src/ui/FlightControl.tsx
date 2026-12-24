import { PublicWorks } from './PublicWorks';
import type { ComponentProps } from 'react';
import type { ManufacturingPanel } from './ManufacturingPanel';
import { materialName } from './ManufacturingPanel';
import {
  emptyOrbit,
  launchTerms,
  missionIds,
  missions,
  redirect,
  services,
  type Service,
} from '../engine/orbit';
import { launch, campStock } from '../engine/settlement';

export function FlightControl({
  camp,
  update,
  setup,
  onFuel,
}: Pick<
  ComponentProps<typeof ManufacturingPanel>,
  'camp' | 'update' | 'setup'
> & { onFuel: () => void }) {
  if (!camp.discoveries['human.orbital_flight']) return null;
  const o = camp.orbit ?? emptyOrbit;
  const slots = 1 + (camp.buildings['human.tracking_array'] ?? 0);
  return (
    <section aria-label="Flight Control" className="flight-control">
      <h3 id="job-Flight" tabIndex={-1}>
        Flight Control
      </h3>
      {!camp.buildings['human.launch_pad'] ? (
        setup('human.launch_pad')
      ) : (
        <>
          <p>
            Satellites {o.satellite}/{slots} · Orbital Labs {o.labs}
          </p>
          {o.satellite > 0 && (
            <>
              <div className="firing-actions">
                {(Object.keys(services) as Service[]).map((s) => (
                  <button
                    key={s}
                    aria-pressed={s === o.service}
                    onClick={() => update((c) => redirect(c, s))}
                  >
                    {services[s]}
                  </button>
                ))}
              </div>
              <p className="hint">
                +{25 * o.satellite}% {services[o.service]} · switch freely
                {o.service === 'freight' ? ' for new trips' : ''}
              </p>
            </>
          )}
          {o.flight && (
            <strong role="status">
              {missions[o.flight.id].name} in flight ·{' '}
              {Math.ceil(o.flight.remaining / 4)}s
            </strong>
          )}
          <PublicWorks space camp={camp} update={update} onFuel={onFuel} />
          <div className="mission-grid">
            {missionIds.map((id) => {
              const m = missions[id];
              if (!camp.discoveries[m.tech]) return null;
              const { cost, reason, seconds } = launchTerms(camp, id);
              return (
                <div className="mission" key={id}>
                  <div>
                    <button
                      disabled={!!reason}
                      onClick={() => update((c) => launch(c, id))}
                    >
                      {m.name} ·{' '}
                      {reason === 'Complete'
                        ? '✓'
                        : o.flight?.id === id
                          ? 'Paid'
                          : seconds + 's'}
                    </button>
                    {reason !== 'Complete' && o.flight?.id !== id && (
                      <small>
                        {cost.map(([k, n]) => (
                          <span
                            key={k}
                            className={campStock(camp, k) < n ? 'cannot' : ''}
                          >
                            {n}{' '}
                            {n === 1
                              ? materialName(k).slice(0, -1)
                              : materialName(k)}{' '}
                            ({Math.floor(campStock(camp, k))} held){' '}
                          </span>
                        ))}
                      </small>
                    )}
                  </div>
                  <p className="hint">
                    {m.effect}
                    {reason &&
                    reason !== 'Complete' &&
                    reason !== 'Flight underway'
                      ? ' · ' + reason
                      : ''}
                  </p>
                  {id === 'satellite' &&
                    slots === o.satellite &&
                    camp.discoveries['human.telemetry'] &&
                    setup('human.tracking_array')}
                </div>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}
