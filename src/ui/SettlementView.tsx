import { useState } from 'react';
import type { HumanCamp } from '../engine/campaign';
import {
  CAMP,
  campBuildings,
  type CampBuildingId,
} from '../content/settlement';
import {
  assignWorker,
  arrivalStatus,
  buildCamp,
  campBuildingAvailable,
  campBuildingCost,
  campHousing,
  campRates,
  campSupply,
  freeWorkers,
} from '../engine/settlement';
import { StructureButton } from './StructureButton';
const n = (value: number) => Number(value.toFixed(2)).toString();
const rate = (value: number) => `${value > 0 ? '+' : ''}${n(value)}/s`;
export function SettlementView({
  camp,
  update,
  returnOrigins,
}: {
  camp: HumanCamp;
  update: (change: (camp: HumanCamp) => HumanCamp) => void;
  returnOrigins: () => void;
}) {
  const [selected, setSelected] = useState<CampBuildingId | null>(null),
    [pinned, setPinned] = useState(false);
  const rates = campRates(camp),
    supply = campSupply(camp),
    arrival = arrivalStatus(camp),
    free = freeWorkers(camp);
  const detail = campBuildings.find((b) => b.id === selected);
  const built = campBuildings.filter(
    (b) =>
      b.maxCount !== undefined && (camp.buildings[b.id] ?? 0) >= b.maxCount,
  );
  const choices = campBuildings.filter(
    (b) => campBuildingAvailable(camp, b.id) && !built.includes(b),
  );
  const buy = (id: CampBuildingId) =>
    update((current) => buildCamp(current, id).camp);
  const inspect = (id: CampBuildingId, pin: boolean) => {
    if (pin || !pinned) {
      setSelected(id);
      setPinned(pin);
    }
  };
  const render = (ids: typeof campBuildings) =>
    ids.map((b) => (
      <StructureButton
        key={b.id}
        structure={b}
        count={camp.buildings[b.id] ?? 0}
        ok={
          camp.resources.wood >= campBuildingCost(camp, b.id) &&
          !built.includes(b)
        }
        reason={built.includes(b) ? 'Maxed' : undefined}
        onInspect={(pin) => inspect(b.id, pin)}
        onBuild={() => buy(b.id)}
      />
    ));
  const other = Object.entries(camp.workers).filter(
    ([job, count]) => !['foraging', 'woodcutting'].includes(job) && count > 0,
  );
  return (
    <div
      className="origins-layout settlement-layout"
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          setSelected(null);
          setPinned(false);
        }
      }}
    >
      <aside className="resource-sidebar" aria-label="Settlement resources">
        <h2>Resources</h2>
        <ul className="settlement-resources">
          {(['food', 'wood'] as const).map((id) => (
            <li key={id}>
              <details>
                <summary>
                  <span>{id === 'food' ? 'Food' : 'Wood'}</span>
                  <strong>{n(camp.resources[id])}</strong>
                  <small className={rates[id] < 0 ? 'cannot' : ''}>
                    {rate(rates[id])}
                  </small>
                </summary>
                <p>
                  Storage {id === 'food' ? CAMP.foodCap : CAMP.woodCap}
                  {camp.resources[id] >=
                  (id === 'food' ? CAMP.foodCap : CAMP.woodCap)
                    ? ' · Full'
                    : ''}
                </p>
                <p>
                  {id === 'food'
                    ? `Foraging +${n(supply.food)}/s · Food demand −${n(supply.demand)}/s`
                    : `Woodcutting +${n(supply.wood)}/s · ${Math.round(supply.fulfillment * 100)}% fed`}
                </p>
              </details>
            </li>
          ))}
          <li>
            <span>People</span>
            <strong>
              {camp.resources.population} / {campHousing(camp)}
            </strong>
            <small>Housing</small>
          </li>
        </ul>
        {(camp.resources.stone > 0 || camp.resources.knowledge > 0) && (
          <details>
            <summary>Other saved supplies</summary>
            <p>
              Stone {n(camp.resources.stone)} · Knowledge{' '}
              {n(camp.resources.knowledge)}
            </p>
          </details>
        )}
      </aside>
      <section className="origins-main" aria-labelledby="human-h">
        <h2 id="human-h">A human community begins</h2>
        <p className="origin-prompt">
          {!(camp.buildings['human.shelter'] ?? 0)
            ? 'Build a Shelter to welcome more people.'
            : !(camp.buildings['human.wood_camp'] ?? 0)
              ? 'Improve woodcutting, or make room for more people.'
              : 'Grow your camp. Practical discoveries come next.'}
        </p>
        {supply.foodNet < -1e-10 && (
          <p className="cannot" role="status">
            {supply.fulfillment < 1
              ? 'Food short. Woodcutting is slowed.'
              : 'Food is falling.'}{' '}
            <a href="#human-workers">Assign foragers</a>
          </p>
        )}
        <section aria-labelledby="human-workers">
          <h3 id="human-workers">
            Workers <span className="hint">{free} unassigned</span>
          </h3>
          <div className="camp-workers">
            {(['foraging', 'woodcutting'] as const).map((job) => (
              <div className="camp-job" key={job}>
                <span>{job === 'foraging' ? 'Foragers' : 'Woodcutters'}</span>
                <button
                  aria-label={`Decrease ${job === 'foraging' ? 'Foragers' : 'Woodcutters'}`}
                  disabled={camp.workers[job] === 0}
                  onClick={() => update((c) => assignWorker(c, job, -1))}
                >
                  −
                </button>
                <strong>{camp.workers[job]}</strong>
                <button
                  aria-label={`Increase ${job === 'foraging' ? 'Foragers' : 'Woodcutters'}`}
                  disabled={free === 0}
                  onClick={() => update((c) => assignWorker(c, job, 1))}
                >
                  +
                </button>
              </div>
            ))}
          </div>
          {other.length > 0 && (
            <details>
              <summary>Other saved assignments</summary>
              {other.map(([job, count]) => (
                <p key={job}>
                  {job}: {count}{' '}
                  <button
                    aria-label={`Release ${job}`}
                    onClick={() => update((c) => assignWorker(c, job, -1))}
                  >
                    −
                  </button>
                </p>
              ))}
              <p>
                Preserved from your save; these jobs are not productive in this
                version.
              </p>
            </details>
          )}
        </section>
        <section aria-labelledby="camp-buildings">
          <h3 id="camp-buildings">Buildings</h3>
          <ul className="structures">{render(choices)}</ul>
          {built.length > 0 && (
            <details className="camp-built">
              <summary>Built · {built.length}</summary>
              <ul className="structures">{render(built)}</ul>
            </details>
          )}
        </section>
        {detail && (
          <section
            className="structure-inspector compact-inspector"
            aria-label="Building details"
          >
            <div className="inspector-header">
              <h3>{detail.name}</h3>
              <button
                aria-label="Close building details"
                onClick={() => {
                  setSelected(null);
                  setPinned(false);
                }}
              >
                Close
              </button>
            </div>
            <p
              className={
                camp.resources.wood >= campBuildingCost(camp, detail.id)
                  ? 'cost-ready'
                  : 'cannot'
              }
            >
              {n(campBuildingCost(camp, detail.id))} wood
            </p>
            <p>{detail.effect}</p>
            <button
              disabled={
                !campBuildingAvailable(camp, detail.id) ||
                camp.resources.wood < campBuildingCost(camp, detail.id) ||
                built.includes(detail)
              }
              onClick={() => buy(detail.id)}
            >
              Build one {detail.name}
            </button>
          </section>
        )}
        <p className="arrival-note">
          {arrival === 'housing'
            ? 'Arrivals paused · housing full'
            : arrival === 'food'
              ? 'Arrivals paused · build a food surplus'
              : `Next arrival in ${Math.ceil((CAMP.arrivalMs - camp.arrivalProgressMs) / 1000)}s`}
        </p>
        <details className="origin-help">
          <summary>Help</summary>
          <p>
            Everyone eats, including unassigned people. Foragers supply food;
            woodcutters supply buildings. A Shelter adds room, not workers. New
            people arrive while fed and housed, then wait for your assignment.
            Shortages slow work and arrivals, without deaths or lost buildings.
            Progress pauses when hidden or closed.
          </p>
        </details>
        <button className="return-origins" onClick={returnOrigins}>
          Return to colony
        </button>
      </section>
      <aside className="activity-sidebar" aria-label="Settlement activity">
        <h2>Event log</h2>
        <ol className="event-log">
          {[...(camp.history ?? [])].reverse().map((event, i) => (
            <li key={i}>
              <p>{event.message}</p>
            </li>
          ))}
        </ol>
      </aside>
    </div>
  );
}
