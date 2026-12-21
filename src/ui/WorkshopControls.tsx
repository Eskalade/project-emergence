import { useState, type ComponentProps } from 'react';
import type { ManufacturingPanel } from './ManufacturingPanel';
import { recipes, queueLimit, type Product } from '../content/manufacturing';
import {
  campCapacity,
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
    first && !camp.manufacturing && !w.paused
      ? manufacturingPreview(camp, first.product, first.batches, first.powered)
          .reason
      : '';
  const rows = w.rules.map((r) => (
    <div key={r.product}>
      <span>
        {recipes[r.product].name} · below {r.target}
        {r.reserve ? ' · reserve' : ''}
      </span>
      <small>
        {w.paused
          ? 'Paused'
          : w.queue.length
            ? 'After queue'
            : camp.manufacturing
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
  return (
    <details className="stock-controls">
      <summary>Auto · {recipe.name}</summary>
      <p className="hint">
        Repeat below target · spare workers only · no power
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
        <button
          disabled={
            !Number.isSafeInteger(+target) || +target <= 0 || +target > cap
          }
          onClick={() =>
            update((c) =>
              setStockRule(c, { product, target: +target, reserve }),
            )
          }
        >
          {rule ? 'Update target' : 'Enable auto'}
        </button>
      </div>
      <small>
        Up to {cap} · makes whole batches of {recipe.yield}
      </small>
    </details>
  );
}
