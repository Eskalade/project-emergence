import {
  causes,
  lessons,
  rivers,
  replanCost,
  type Cause,
  type River,
} from '../content/chronicle';
import { discoveries, type DiscoveryId } from '../content/settlement';
import type { HumanCamp } from '../engine/campaign';
import { campSupply } from '../engine/settlement';
import { chooseRiver } from '../engine/chronicle';

function stamp(s: number) {
  return Math.floor(s / 60) + 'm ' + Math.floor(s % 60) + 's';
}
export function Chronicle({
  camp,
  update,
  research,
}: {
  camp: HumanCamp;
  update: (fn: (c: HumanCamp) => HumanCamp) => void;
  research: (id: DiscoveryId) => void;
}) {
  const m = camp.chronicle;
  const entries = (Object.entries(m?.records ?? {}) as [Cause, number][]).sort(
    (a, b) => b[1] - a[1],
  );
  const pending = lessons.filter(
    (l) =>
      !camp.discoveries[l.id] &&
      l.paths.some((key) => m?.records[key] !== undefined),
  );
  const river = m?.river;
  return (
    <details className="chronicle">
      <summary>
        Chronicle · {entries.length}
        {pending.length > 0 && <strong> · {pending.length} to research</strong>}
        {m?.records.river !== undefined && !river && (
          <strong> · River choice</strong>
        )}
      </summary>
      {m?.records.river !== undefined && (
        <section aria-label="Riverbank">
          <h4>
            Riverbank ·{' '}
            {river
              ? rivers[river.use].name + ' since ' + stamp(river.time)
              : 'Choose a use'}
          </h4>
          <p>
            {river
              ? 'Change for ' + replanCost + ' Knowledge'
              : 'First choice is free. You can return later.'}
          </p>
          <div className="river-choices">
            {(Object.keys(rivers) as River[]).map((id) => (
              <button
                key={id}
                aria-pressed={river?.use === id}
                disabled={
                  river?.use === id ||
                  (!!river && camp.resources.knowledge < replanCost)
                }
                onClick={() => update((c) => chooseRiver(c, id))}
              >
                <strong>{rivers[id].name}</strong>
                <small>{rivers[id].effect}</small>
                <small>
                  Net Food{' '}
                  {campSupply({
                    ...camp,
                    chronicle: {
                      ...m,
                      river: { use: id, time: camp.simulationSeconds },
                    },
                  }).foodNet.toFixed(2)}
                  /s
                </small>
              </button>
            ))}
          </div>
        </section>
      )}
      {pending.length > 0 && (
        <div className="firing-actions">
          {pending.map((l) => {
            const d = discoveries.find((t) => t.id === l.id)!;
            return (
              <button
                key={l.id}
                onClick={(event) => {
                  event.currentTarget
                    .closest('details')
                    ?.removeAttribute('open');
                  research(l.id);
                }}
              >
                Research {d.name} · {d.knowledge} →
              </button>
            );
          })}
        </div>
      )}
      <details>
        <summary>What can we learn?</summary>
        {lessons.map((l) => {
          const d = discoveries.find((t) => t.id === l.id)!;
          return (
            <p key={l.id}>
              <strong>{d.name}</strong> ·{' '}
              {camp.discoveries[l.id] || pending.includes(l)
                ? d.effect
                : l.hint}
            </p>
          );
        })}
      </details>
      {!entries.length && (
        <p>Village milestones will appear here as you play.</p>
      )}
      <ol>
        {entries.map(([key, time]) => {
          const l = lessons.find((x) => x.paths.some((p) => p === key));
          const d = l && discoveries.find((x) => x.id === l.id);
          const paid = d && camp.discoveryRecord?.[d.id];
          return (
            <li key={key}>
              <time>{stamp(time)}</time>
              <div>
                {key === 'river' && river
                  ? 'The river shifted. The village chose ' +
                    rivers[river.use].name +
                    ' · ' +
                    rivers[river.use].effect
                  : causes[key]}
                {d && (
                  <p>
                    <strong>{d.name}</strong> ·{' '}
                    {paid
                      ? 'Learned at ' + stamp(paid.time)
                      : camp.discoveries[d.id]
                        ? 'Learned'
                        : 'Revealed'}
                  </p>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </details>
  );
}
