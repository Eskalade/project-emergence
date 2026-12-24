import { lane, laneJob } from '../engine/lines';
import { useState, type ComponentProps } from 'react';
import type { ManufacturingPanel } from './ManufacturingPanel';
import {
  recipes,
  reserves,
  type Guard,
  queueLimit,
  type Product,
} from '../content/manufacturing';
import {
  campCapacity,
  canAutomate,
  editOrder,
  manufacturingPreview,
  setStockRule,
  stockPlan,
  toggleWorkshop,
} from '../engine/settlement';

type Props = Pick<ComponentProps<typeof ManufacturingPanel>, 'camp' | 'update'>;

export function WorkshopList({ camp, update }: Props) {
  const w = camp.workshop;
  if (!w || (!w.queue.length && !w.rules.length && !w.paused)) return null;
  const first = w.queue[0];
  const wait =
    first && !laneJob(camp, first.product) && !w.paused
      ? manufacturingPreview(camp, first.product, first.batches, first.powered)
          .reason
      : '';
  const rows = w.rules.map((r) => (
    <div key={r.product}>
      <span>
        {recipes[r.product].name} · below {r.target}
        {r.robotic ? ' · robotic' : ''}
        {r.guard
          ? ' · ' + reserves[r.guard.resource] + ' ≥ ' + r.guard.minimum
          : ''}
        {r.reserve ? ' · reserve' : ''}
      </span>
      <small>
        {w.paused
          ? 'Paused'
          : w.queue.some((j) => lane(camp, j.product) === lane(camp, r.product))
            ? 'After queue'
            : laneJob(camp, r.product)
              ? 'After job'
              : stockPlan(camp, r).reason || 'Ready'}
      </small>
      <button
        aria-label={'Stop automatic ' + recipes[r.product].name}
        onClick={() => update((c) => setStockRule(c, { ...r, target: 0 }))}
      >
        Off
      </button>
    </div>
  ));
  return (
    <div className="workshop-list">
      <div>
        <strong>
          {w.queue.length
            ? 'Queue ' + w.queue.length + '/' + queueLimit
            : 'Stock targets'}
        </strong>
        <button onClick={() => update(toggleWorkshop)}>
          {w.paused ? 'Resume starts' : 'Pause starts'}
        </button>
      </div>
      {w.queue.map((j, i) => (
        <div key={i}>
          <span>
            {i + 1}. {j.batches * recipes[j.product].yield}{' '}
            {recipes[j.product].name}
            {lane(camp, j.product) !== 'shared' &&
              ' · ' + lane(camp, j.product)}
            {j.powered ? ' · powered' : ''}
          </span>
          {i > 0 && (
            <button
              aria-label={'Move order ' + (i + 1) + ' to front'}
              onClick={() => update((c) => editOrder(c, i, 'first'))}
            >
              First
            </button>
          )}
          <button
            aria-label={'Remove order ' + (i + 1)}
            onClick={() => update((c) => editOrder(c, i, 'remove'))}
          >
            Remove
          </button>
        </div>
      ))}
      {wait && <p className="cannot">Queue waiting · {wait}</p>}
      {w.rules.length > 2 ? (
        <details className="rule-group">
          <summary>Manage {w.rules.length} targets</summary>
          {rows}
        </details>
      ) : (
        rows
      )}
    </div>
  );
}
export function StockControls({
  camp,
  update,
  product,
}: Props & { product: Product }) {
  const rule = camp.workshop?.rules.find((r) => r.product === product);
  const cap = Math.floor(campCapacity(camp)[product]),
    recipe = recipes[product];
  const [target, setTarget] = useState(
    String(rule?.target ?? Math.min(cap, recipe.yield * 5)),
  );
  const [reserve, setReserve] = useState(rule?.reserve ?? true);
  const [floor, setFloor] = useState<Guard['resource'] | ''>(
    rule?.guard?.resource ?? '',
  );
  const [minimum, setMinimum] = useState(String(rule?.guard?.minimum ?? 1));
  const [robotic, setRobotic] = useState(!!rule?.robotic);
  const max = floor ? Math.floor(campCapacity(camp)[floor]) : 0;
  return (
    <details className="stock-controls">
      <summary>Auto · {recipe.name}</summary>
      <p className="hint">
        Repeat below target · {robotic ? 'no workers' : 'spare workers only'}
      </p>
      <div className="firing-actions">
        <label>
          Below{' '}
          <input
            type="number"
            min={1}
            max={cap}
            value={target}
            onChange={(e) => setTarget(e.target.value)}
          />
        </label>
        <label>
          <input
            type="checkbox"
            checked={reserve}
            onChange={(e) => setReserve(e.target.checked)}
          />{' '}
          Keep inputs for 1 batch
        </label>
        {camp.discoveries['human.relay_logic'] && (
          <>
            <label>
              Protect{' '}
              <select
                aria-label="Protected stock"
                value={floor}
                onChange={(e) => setFloor(e.target.value as typeof floor)}
              >
                <option value="">No floor</option>
                {Object.entries(reserves).map(([id, name]) => (
                  <option key={id} value={id}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
            {floor && (
              <label>
                Keep at least{' '}
                <input
                  type="number"
                  min={1}
                  max={max}
                  value={minimum}
                  onChange={(e) => setMinimum(e.target.value)}
                />{' '}
                / {max} after payment
              </label>
            )}
          </>
        )}
        {canAutomate(camp, product) && (
          <label>
            <input
              type="checkbox"
              checked={robotic}
              onChange={(e) => setRobotic(e.target.checked)}
            />{' '}
            Robotic · 1 Design + 4 Electrical Power per batch
          </label>
        )}
        <button
          disabled={
            (!!floor &&
              (!Number.isSafeInteger(+minimum) ||
                +minimum < 1 ||
                +minimum > max)) ||
            !Number.isSafeInteger(+target) ||
            +target <= 0 ||
            +target > cap
          }
          onClick={() =>
            update((c) =>
              setStockRule(c, {
                product,
                target: +target,
                reserve,
                ...(floor
                  ? { guard: { resource: floor, minimum: +minimum } }
                  : {}),
                ...(robotic ? { robotic: true as const } : {}),
              }),
            )
          }
        >
          {rule ? 'Update target' : 'Enable auto'}
        </button>
      </div>
      <small>
        Up to {cap} · makes whole batches of {recipe.yield}
        {robotic ? ' · First turn after manual orders, then rotates.' : ''}
      </small>
    </details>
  );
}
