import type { HumanCamp } from '../engine/campaign';
import {
  paths,
  signature,
  pathsList,
  progress,
  follow,
  honours,
  incidents,
  evidence,
  credits,
  type Heritage as RecordBook,
  type Path,
} from '../engine/heritage';
function target(h: RecordBook | undefined, p: Path) {
  const n = progress(h, p),
    s = paths[p];
  return n + '/' + (n < s[4] ? s[4] : s[5]);
}
export function Title({ h }: { h: RecordBook | undefined }) {
  const last = honours(h).at(-1);
  return (
    <>
      {last && ' · ' + paths[last.p][0]}
      {signature(h) && ' · ' + signature(h)}
      {h?.pinned && ' · ' + paths[h.pinned][3] + ' ' + target(h, h.pinned)}
    </>
  );
}
const story: Record<Path, string> = {
  maritime: 'The river became our road. Each port remembers a different cargo.',
  industrial:
    'Our workshops grew into districts, each with a craft of its own.',
  scholarly:
    'What began at the hearth became a school. Our discoveries outlived their teachers.',
  stewardship: 'We learned to measure a harvest by what grew back.',
  automated: 'When the crews went home, the machines kept working.',
  orbital: 'Our maps once ended at the horizon. Now they begin there.',
};
function stamp(s: number) {
  return Math.floor(s / 60) + 'm ' + Math.floor(s % 60) + 's';
}
export function Heritage({
  camp,
  update,
}: {
  camp: HumanCamp;
  update: (fn: (c: HumanCamp) => HumanCamp) => void;
}) {
  const h = camp.heritage,
    history = honours(h),
    first = history[0],
    last = history.at(-1);
  const notes = Object.entries(h?.notes ?? {}).sort(
    (a, b) => b[1].at - a[1].at,
  );
  return (
    <details className="heritage">
      <summary>
        Civilisation · {history.length}/12 achievements · Lessons {credits(h)}
      </summary>
      {first && last && (
        <p>
          <strong>{story[last.p]}</strong> First known as {paths[first.p][0]}.{' '}
          {last !== first && (
            <>
              Latest · {last.name} at {stamp(last.at)} with {last.population}{' '}
              people.
            </>
          )}
        </p>
      )}
      <p>
        Each achievement names your civilisation. Earn both in a path for one
        free tradition switch.
      </p>
      {!!h?.crafts?.length && (
        <p>
          <strong>{signature(h)}</strong> · First deliveries from specialist
          lines in order ·{' '}
          {h.crafts.map((id) => evidence('industrial', id)).join(' → ')}
        </p>
      )}
      <details>
        <summary>How memories help</summary>
        <p>
          Repeat a barge route or a delivered recipe with the same crew type, or
          let a harvested grove regrow again. Look for Council ready in the
          Chronicle while work is underway.
        </p>
        <p>
          A forecast miss unlocks help with preserving. A grid shortage unlocks
          a quick charge with an auxiliary generator. Recovering delayed cargo,
          mastering woodland care or retrying a failed stock mandate raises the
          matching limit.
        </p>
      </details>
      <div className="heritage-paths">
        {pathsList.map((p) => {
          const s = paths[p],
            n = progress(h, p),
            done = n === s[5];
          return (
            <section key={p}>
              <strong>{s[0]}</strong>
              <div>
                {n >= s[4] ? '✓ ' : ''}
                {s[1]} · {done ? '✓ ' : ''}
                {s[2]}
              </div>
              <small>{s[3]}</small>
              {n > 0 && (
                <small>
                  {h?.deeds[p]
                    ?.map((d) => evidence(p, d.id))
                    .filter((v, i, a) => a.indexOf(v) === i)
                    .join(' · ')}
                </small>
              )}
              {done ? (
                <strong>Lesson earned</strong>
              ) : (
                <button
                  aria-pressed={h?.pinned === p}
                  onClick={() => update((c) => follow(c, p))}
                >
                  {h?.pinned === p ? 'Unfollow' : 'Follow'} {s[0]} ·{' '}
                  {target(h, p)}
                </button>
              )}
            </section>
          );
        })}
      </div>
      {history.length > 0 && (
        <>
          <h4>Achievements</h4>
          <ol>
            {history.reverse().map((d) => (
              <li key={d.name}>
                <time>{stamp(d.at)}</time>
                <span>
                  {d.name} · {evidence(d.p, d.id)} · {d.population} people
                </span>
              </li>
            ))}
          </ol>
        </>
      )}
      {notes.length > 0 && (
        <>
          <h4>Institutional memory</h4>
          <ol>
            {notes.map(([key, n]) => (
              <li key={key}>
                <time>{stamp(n.at)}</time>
                <span>
                  {incidents[key as keyof typeof incidents]}
                  {n.stock
                    ? ' · ' +
                      evidence('industrial', n.stock.product) +
                      ' ' +
                      n.value +
                      '/' +
                      n.stock.target
                    : key === 'miss'
                      ? ' · predicted ' + n.value.toFixed(2)
                      : key === 'shortage'
                        ? ' · ' + n.value.toFixed(2) + ' power'
                        : n.value
                          ? ' · ' + n.value + ' loads'
                          : ''}{' '}
                  · {n.food.toFixed(2)} food · {n.population} people
                </span>
              </li>
            ))}
          </ol>
        </>
      )}
    </details>
  );
}
