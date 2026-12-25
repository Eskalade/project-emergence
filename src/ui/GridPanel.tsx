import { EnergyAuthority } from './Institutions';
import type { HumanCamp } from '../engine/campaign';
import {
  circuits,
  connected,
  services,
  switchGrid,
  type dispatch,
} from '../engine/grid';
const fmt = (v: number) => Number(v.toFixed(2));
export function GridPanel({
  camp,
  grid,
  update,
}: {
  camp: HumanCamp;
  grid: ReturnType<typeof dispatch>;
  update: (fn: (c: HumanCamp) => HumanCamp) => void;
}) {
  const priority = camp.grid?.priority ?? [];
  const available = [
    ...priority,
    ...circuits.filter((id) => !priority.includes(id)),
  ].filter((id) => connected(camp, id));
  const generators = camp.buildings['human.aux_generator'] ?? 0;
  if (!available.length && !generators) return null;
  const short = grid.short > 1e-8;
  return (
    <section aria-label="Grid dispatch" className="dispatch">
      <h3 tabIndex={-1} id="action-grid">
        Grid dispatch ·{' '}
        <span className={short ? 'cannot' : 'cost-ready'}>
          {short ? 'Brownout' : 'Stable'}
        </span>
      </h3>
      <p>
        Supply {fmt(grid.generation)}/s · draw {fmt(grid.draw + grid.fab)}/s ·{' '}
        {fmt(camp.resources.electricalPower ?? 0)} stored
      </p>
      <EnergyAuthority camp={camp} update={update} />
      {generators > 0 && (
        <div className="firing-actions">
          <button
            aria-pressed={!!camp.grid?.auxiliary}
            onClick={() => update((c) => switchGrid(c, 'auxiliary'))}
          >
            Backup {camp.grid?.auxiliary ? 'on' : 'off'}
          </button>
          <small>
            {fmt(camp.resources.briquettes ?? 0)} Briquettes ·{' '}
            {grid.burn > 0
              ? '−' + fmt(grid.burn) + '/s'
              : camp.grid?.auxiliary && !(camp.resources.briquettes ?? 0)
                ? 'Press more fuel'
                : 'up to +' + generators * 2 + '/s'}
          </small>
        </div>
      )}
      {available.length > 0 && (
        <>
          <p className="hint">
            {short
              ? 'Short ' +
                fmt(grid.short) +
                '/s · prioritise essential loads or add supply.'
              : grid.net < -1e-8
                ? 'Battery · ' +
                  Math.ceil((camp.resources.electricalPower ?? 0) / -grid.net) +
                  's left at current draw'
                : 'Enable services in priority order. Fabs draw first.'}
          </p>
          {available.map((id) => {
            const on = priority.includes(id);
            const name = services[id].name;
            return (
              <div key={id} className="grid-service">
                <button
                  aria-pressed={on}
                  onClick={() => update((c) => switchGrid(c, id))}
                >
                  {on ? priority.indexOf(id) + 1 + '. ' : ''}
                  {name}
                </button>
                <span
                  className={
                    on && grid.sent[id] + 1e-8 < grid.need[id] ? 'cannot' : ''
                  }
                >
                  {on
                    ? grid.need[id]
                      ? fmt(grid.sent[id]) + '/' + fmt(grid.need[id])
                      : 'Idle'
                    : 'Off'}
                </span>
                <button
                  aria-label={'Prioritise ' + name}
                  disabled={!on || priority[0] === id}
                  onClick={() => update((c) => switchGrid(c, id, true))}
                >
                  ↑
                </button>
                <small>{services[id].effect}</small>
              </div>
            );
          })}
        </>
      )}
    </section>
  );
}
