import { useState } from 'react';
import { Heritage, Title } from './Heritage';
import {
  counsel,
  redirect,
  idleReason,
  stopFocus,
  convene,
  remaining,
  effect,
  interval,
} from '../engine/counsel';
import { credits, practices } from '../engine/heritage';
import {
  adopt,
  earned,
  switchCost,
  traditions,
  traditionIds,
} from '../engine/traditions';
import {
  causes,
  lessons,
  rivers,
  replanCost,
  type Cause,
  type River,
} from '../content/chronicle';
import { discoveries, type DiscoveryId } from '../content/settlement';
import { councilFocus, type HumanCamp } from '../engine/campaign';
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
  const focus = camp[councilFocus],
    wait = remaining(camp),
    options = wait
      ? focus
        ? counsel(camp).filter(
            (o) => o.practice !== 'power' && o.key !== focus.key,
          )
        : []
      : counsel(camp),
    idle = idleReason(camp, options),
    decision = camp.heritage?.decision;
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
  const ready = traditionIds.filter((id) => earned(camp, id));
  const visible = traditionIds.filter((id) =>
    traditions[id].tech.some((k) => camp.discoveries[k]),
  );
  const [free, setFree] = useState(false);
  const available = credits(camp.heritage);
  const redeem = free && !!camp.tradition && available > 0;
  const cost = camp.tradition && !redeem ? switchCost : 0;
  return (
    <details className="chronicle">
      <summary>
        Chronicle · {entries.length}
        {!!ready.length && (
          <strong>
            {' '}
            ·{' '}
            {camp.tradition
              ? traditions[camp.tradition].name
              : 'Choose tradition'}{' '}
            ({ready.length})
          </strong>
        )}
        {pending.length > 0 && <strong> · {pending.length} to research</strong>}
        {m?.records.river !== undefined && !river && (
          <strong> · River choice</strong>
        )}
        <Title h={camp.heritage} />
        {focus && idle ? (
          <strong className="idle-repeat">
            {' '}
            · {focus.label} idle
            {options.some((o) => o.practice !== 'power') ? ' · Switch' : ''}
          </strong>
        ) : focus ? (
          ' · ' + focus.name + (focus.count ? ' ×' + focus.count : ' queued')
        ) : wait > 0 ? (
          ' · Council ' + wait + 's'
        ) : options.length > 0 ? (
          <strong> · Council ready</strong>
        ) : null}
      </summary>
      {(options.length > 0 || !!decision) && (
        <section className="counsel" aria-label="Council decisions">
          <h4>{idle ?? 'Put experience to work'}</h4>
          {focus && (
            <p>
              {idle ? 'Idle' : focus.count ? 'Repeating' : 'Queued'} ·{' '}
              {focus.name} · size ≥ {focus.batches} · minimum {focus.minimum}{' '}
              {focus.key === 'grove' || focus.key.startsWith('port-')
                ? 'seconds'
                : 'work'}{' '}
              {focus.count > 0 &&
                '· ' +
                  focus.count +
                  (focus.count === 1 ? ' use' : ' uses')}{' '}
              <button onClick={() => update(stopFocus)}>Stop repeating</button>
            </p>
          )}
          {decision && !focus && (
            <p>
              Last · {practices[decision.practice]} ·{' '}
              {effect(decision.practice, decision.gain)} at {stamp(decision.at)}
            </p>
          )}
          {wait > 0 ? (
            <>
              <p>Next decision in {wait}s</p>
              {options.length > 0 && (
                <details>
                  <summary>Change next repeat</summary>
                  {options.map((o) => (
                    <button
                      type="button"
                      key={o.key}
                      onClick={() => update((c) => redirect(c, o.key))}
                    >
                      Queue {o.label} · min {o.gain}{' '}
                      {o.practice === 'pilots' || o.practice === 'grove'
                        ? 'seconds'
                        : 'work'}
                    </button>
                  ))}
                </details>
              )}
            </>
          ) : options.length ? (
            <>
              <p>
                {focus
                  ? 'One use ends the repeat. Switch to keep repeating.'
                  : 'Choose one or wait · ' + interval + 's shared recovery.'}
              </p>
              <div className="heritage-paths">
                {options.map((o) => (
                  <div className="council-choice" key={o.key}>
                    <button
                      type="button"
                      onClick={() => update((c) => convene(c, o.key))}
                    >
                      <strong>
                        {practices[o.practice]} · {effect(o.practice, o.gain)}
                      </strong>
                      {o.estimate && <small>{o.estimate}</small>}
                      <small>
                        {o.source} at {stamp(o.at)}
                      </small>
                    </button>
                    {o.practice !== 'power' && (
                      <button
                        aria-label={
                          (focus ? 'Switch repeat to ' : 'Use & repeat ') +
                          o.source
                        }
                        onClick={() => update((c) => convene(c, o.key, true))}
                      >
                        {focus ? 'Switch repeat' : 'Use & repeat'}
                      </button>
                    )}
                  </div>
                ))}
              </div>
              {!focus && options.some((o) => o.practice !== 'power') && (
                <p>
                  Repeat helps the same work at this size or larger, only for
                  equal or greater savings. Never starts orders or spends fuel.
                  Ends on reload.
                </p>
              )}
            </>
          ) : (
            <p>
              {focus
                ? 'Matching work resumes automatically.'
                : 'Ready for a familiar job, voyage or recovery.'}
            </p>
          )}
        </section>
      )}
      <Heritage camp={camp} update={update} />
      {!!visible.length && (
        <section aria-label="Settlement traditions">
          <h4>Traditions · one active</h4>
          <p>
            {cost
              ? 'Switch for ' + cost + ' Knowledge'
              : redeem
                ? 'Switch for one lesson'
                : 'First choice is free'}
          </p>
          {camp.tradition && available > 0 && (
            <label>
              <input
                type="checkbox"
                checked={redeem}
                onChange={(e) => setFree(e.target.checked)}
              />{' '}
              Use a lesson instead of {switchCost} Knowledge ({available} left)
            </label>
          )}
          <div className="river-choices">
            {visible.map((id) => {
              const t = traditions[id],
                unlocked = ready.includes(id);
              const needs = [
                ...t.tech
                  .filter((k) => !camp.discoveries[k])
                  .map((k) => discoveries.find((d) => d.id === k)!.name),
                ...(!t.earned(camp) ? [t.milestone] : []),
              ];
              return (
                <button
                  key={id}
                  aria-pressed={camp.tradition === id}
                  disabled={
                    !unlocked ||
                    camp.tradition === id ||
                    camp.resources.knowledge < cost
                  }
                  onClick={() => {
                    update((c) => adopt(c, id, redeem));
                    setFree(false);
                  }}
                >
                  <strong>
                    {t.name}
                    {camp.tradition === id ? ' · Active' : ''}
                  </strong>
                  <small>{t.effect}</small>
                  <small>
                    {unlocked ? '✓ ' + t.milestone : needs.join(' · ')}
                  </small>
                </button>
              );
            })}
          </div>
        </section>
      )}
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
