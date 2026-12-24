import type { ComponentProps } from 'react';
import { materialName, type ManufacturingPanel } from './ManufacturingPanel';
import {
  affordable,
  commission,
  complete,
  taskCost,
  networkIds,
  networks,
  offer,
  scanDelay,
  surveyIds,
  surveys,
} from '../engine/projects';
import type { CampResource } from '../content/settlement';
import { campStock } from '../engine/settlement';

type Props = Pick<
  ComponentProps<typeof ManufacturingPanel>,
  'camp' | 'update'
> & { onFuel: () => void };
export function PublicWorks({
  camp,
  update,
  onFuel,
  space = false,
}: Props & { space?: boolean }) {
  const flightBill = taskCost(camp);
  const ids = networkIds.filter((id) => camp.discoveries[networks[id].tech]);
  const f = camp.orbit?.flight,
    w = camp.works,
    b = w?.boost;
  const mars = f?.id === 'mars' || camp.orbit?.mars;
  if (!ids.length && !space) return null;
  const bill = (items: readonly (readonly [CampResource, number])[]) => (
    <small>
      {items.map(([k, n]) => (
        <span key={k} className={campStock(camp, k) < n ? 'cannot' : ''}>
          {n} {materialName(k)} ({Math.floor(campStock(camp, k))} held){' '}
        </span>
      ))}
    </small>
  );
  return (
    <div className="public-works">
      {space && f && (
        <div className="mission">
          <strong>Mission operations</strong>
          {f.task ? (
            <p>
              {f.task === 'navigate'
                ? 'Course refined'
                : networks[f.task].name + ' supplied'}{' '}
              ✓
            </p>
          ) : (
            <>
              <p className="hint">
                One optional task · {bill(flightBill)}
                {camp.tradition === 'tables' &&
                  ' · Reference tables replace Designs'}
              </p>
              <div>
                <button
                  disabled={f.remaining < 4 || !affordable(camp, flightBill)}
                  onClick={() =>
                    update((c) =>
                      commission(c, { kind: 'flight', id: 'navigate' }),
                    )
                  }
                >
                  Refine course · −25% remaining
                </button>
                {ids
                  .filter((id) => complete(camp, id))
                  .map((id) => (
                    <button
                      key={id}
                      disabled={!!b || !affordable(camp, flightBill)}
                      onClick={() =>
                        update((c) => commission(c, { kind: 'flight', id }))
                      }
                    >
                      Send data · {networks[id].name} service
                    </button>
                  ))}
              </div>
              {!ids.some((id) => complete(camp, id)) && !!ids.length && (
                <p className="hint">
                  Finish public works to send data for a service instead.
                </p>
              )}
            </>
          )}
        </div>
      )}
      {space && !!mars && (
        <section aria-label="Mars survey" className="mission">
          <strong>Mars survey · {w?.scans?.length ?? 0}/3</strong>
          <p className="hint">
            {camp.tradition === 'survey'
              ? 'Planetary atlas · all three programmes active at +25% speed.'
              : 'Simulated sites · focus one research programme for +25% production speed. Switch freely after scanning. Scans remain after arrival.'}
          </p>
          <div className="mission-grid">
            {surveyIds.map((id) => {
              const known = w?.scans?.includes(id),
                delay = scanDelay(camp, id),
                s = surveys[id];
              return (
                <div key={id} className="mission">
                  <button
                    aria-pressed={
                      camp.tradition === 'survey' || w?.focus === id
                    }
                    disabled={
                      camp.tradition === 'survey' ||
                      !!delay ||
                      (!known && !affordable(camp, s.cost))
                    }
                    onClick={() =>
                      update((c) => commission(c, { kind: 'survey', id }))
                    }
                  >
                    {s.name}
                    {delay
                      ? ' · opens in ' + delay + 's'
                      : known
                        ? camp.tradition === 'survey' || w?.focus === id
                          ? ' · Focused'
                          : ' · Focus'
                        : ''}
                  </button>
                  {!known && bill(s.cost)}
                  <p className="hint">
                    {known && s.finding + ' · '}
                    {s.goods.map(materialName).join(', ')}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      )}
      {!!ids.length && (
        <>
          {camp.buildings['human.char_kiln'] &&
            campStock(camp, 'charcoal') < 4 &&
            !camp.charcoal && (
              <button onClick={onFuel}>
                Low charcoal · refuel steel production →
              </button>
            )}
          <details>
            <summary>
              Public works · {ids.filter((id) => complete(camp, id)).length}/
              {ids.length}
              {b
                ? ' · ' +
                  networks[b.id].name +
                  ' ' +
                  Math.ceil(b.ticks / 4) +
                  's'
                : ''}
            </summary>
            <div className="mission-grid">
              {ids.map((id) => {
                const n = networks[id],
                  { label, cost, step, service } = offer(camp, id);
                return (
                  <div key={id} className="mission">
                    <strong>
                      {n.name} · {step}/{n.stages.length}
                    </strong>
                    <p className="hint">
                      {service ? '✓ ' : ''}
                      {n.benefit}
                    </p>
                    <div>
                      <button
                        disabled={!affordable(camp, cost) || (service && !!b)}
                        onClick={() =>
                          update((c) =>
                            commission(c, { kind: 'works', id, step }),
                          )
                        }
                      >
                        {label}
                      </button>
                      {bill(cost)}
                    </div>
                    <p className="hint">
                      Service · +50% {id === 'control' ? 'robotic' : 'staffed'}{' '}
                      speed for 90 working seconds
                    </p>
                  </div>
                );
              })}
            </div>
            {b && (
              <button
                onClick={() =>
                  update((c) => commission(c, { kind: 'end', id: b.id }))
                }
              >
                End service · lose remaining time
              </button>
            )}
            <small>
              One service at a time · pauses when idle · manual renewal
            </small>
          </details>
        </>
      )}
    </div>
  );
}
