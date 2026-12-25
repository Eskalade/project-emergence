import { useState, type ComponentProps } from 'react';
import {
  campBuildings,
  type CampBuilding,
  type CampDiscovery,
} from '../content/settlement';
import { recipes, products, type Product } from '../content/manufacturing';
import { missionIds, missions } from '../engine/orbit';
import { takeOver } from '../engine/delegation';
import type { Objective } from '../engine/objective';
import { objectivePlan, type Need } from '../engine/objectivePlan';
import {
  campCapacity,
  productAvailable,
  campBuildingAvailable,
} from '../engine/settlement';
import {
  materialName,
  isProduct,
  type ManufacturingPanel,
} from './ManufacturingPanel';
import type { View } from './settlementLayout';

type Props = Pick<
  ComponentProps<typeof ManufacturingPanel>,
  'camp' | 'update'
> & {
  choices: CampBuilding[];
  research: CampDiscovery[];
  jump: (view: View, id?: string) => void;
  openJob: (name: string) => void;
  showProduct: (p: Product) => void;
};
export function ObjectivePanel({
  camp,
  update,
  choices,
  research,
  jump,
  openJob,
  showProduct,
}: Props) {
  const g = camp.objective;
  const plan = objectivePlan(camp);
  const [editing, setEditing] = useState(false);
  const [picked, pick] = useState('');
  const [amount, setAmount] = useState('1');
  const groups: {
    label: string;
    options: { name: string; goal: Objective }[];
  }[] = !editing
    ? []
    : [
        {
          label: 'Buildings',
          options: choices.map((b) => ({
            name: b.name,
            goal: {
              kind: 'build',
              id: b.id,
              target: (camp.buildings[b.id] ?? 0) + 1,
            },
          })),
        },
        {
          label: 'Discoveries',
          options: research.map((t) => ({
            name: t.name,
            goal: { kind: 'research', id: t.id },
          })),
        },
        {
          label: 'Stock',
          options: products
            .filter((p) => productAvailable(camp, p))
            .map((p) => ({
              name: recipes[p].name,
              goal: { kind: 'stock', id: p, target: +amount },
            })),
        },
        {
          label: 'Missions',
          options: missionIds
            .filter(
              (id) =>
                camp.discoveries[missions[id].tech] &&
                (!(id === 'moon' || id === 'mars') || !camp.orbit?.[id]),
            )
            .map((id) => ({
              name: missions[id].name,
              goal: { kind: 'launch', id, target: (camp.orbit?.[id] ?? 0) + 1 },
            })),
        },
      ];
  const key = (o: Objective) => o.kind + '-' + o.id;
  const selection = groups
    .flatMap((t) => t.options)
    .find((o) => key(o.goal) === picked)?.goal;
  const max =
    selection?.kind === 'stock'
      ? Math.floor(campCapacity(camp)[selection.id])
      : 0;
  function save(goal?: Objective) {
    update((c) => {
      const next = { ...takeOver(c) };
      if (goal) next.objective = goal;
      else delete next.objective;
      return next;
    });
    pick('');
    setAmount('1');
    setEditing(false);
  }
  function locate(r: Need) {
    if (r.facility && !camp.buildings[r.facility]) {
      if (campBuildingAvailable(camp, r.facility)) jump('City', r.facility);
      else jump('Research');
      return;
    }
    if (isProduct(r.id)) {
      if (productAvailable(camp, r.id)) showProduct(r.id);
      else jump('Research');
      return;
    }
    if (r.id.endsWith('Power')) openJob(r.id);
    else if (['bricks', 'lime', 'charcoal', 'fibre', 'concrete'].includes(r.id))
      openJob(materialName(r.id));
    else jump('People');
  }
  const short = plan?.direct.filter((r) => r.held < r.required);
  const missing =
    short?.find((r) => r.held + r.paid < r.required) ?? short?.[0];
  const shortage = (r: Need) =>
    'Short ' +
    Math.ceil((r.required - r.held) * 100) / 100 +
    ' ' +
    materialName(r.id);
  return (
    <section
      id="objective-panel"
      tabIndex={-1}
      className="objective"
      aria-label="Objective"
    >
      <div>
        {g && plan ? (
          <>
            <strong>{plan.name}</strong>
            {plan.done ? (
              <span>✓ {g.kind === 'stock' ? 'In stock' : 'Complete'}</span>
            ) : (
              <>
                <button
                  onClick={() => {
                    if (g.kind === 'build') jump('City', g.id);
                    else if (g.kind === 'research') jump('Research', g.id);
                    else if (g.kind === 'stock') showProduct(g.id);
                    else openJob('Flight');
                  }}
                >
                  {plan.ready ? 'Ready · View' : plan.reason || 'View goal'}
                </button>
                {missing && (
                  <button className="shortage" onClick={() => locate(missing)}>
                    {shortage(missing)}
                    {missing.status ? ' · ' + missing.status : ''}
                  </button>
                )}
              </>
            )}
            <button onClick={() => save()}>Clear goal</button>
          </>
        ) : null}
        <button aria-expanded={editing} onClick={() => setEditing(!editing)}>
          {editing ? 'Cancel' : g ? 'Change goal' : 'Choose goal'}
        </button>
      </div>
      {editing && (
        <div>
          <select
            aria-label="Settlement goal"
            value={selection ? picked : ''}
            onChange={(e) => {
              pick(e.target.value);
              setAmount('1');
            }}
          >
            <option value="">Select an objective</option>
            {groups
              .filter((t) => t.options.length)
              .map((t) => (
                <optgroup key={t.label} label={t.label}>
                  {t.options.map((o) => (
                    <option key={key(o.goal)} value={key(o.goal)}>
                      {o.name}
                    </option>
                  ))}
                </optgroup>
              ))}
          </select>
          {selection?.kind === 'stock' && (
            <label>
              Hold{' '}
              <input
                type="number"
                min={1}
                max={max}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />{' '}
              / {max}
            </label>
          )}
          <button
            disabled={
              !selection ||
              (selection.kind === 'stock' &&
                (!Number.isSafeInteger(+amount) ||
                  +amount < 1 ||
                  +amount > max))
            }
            onClick={() => save(selection)}
          >
            Track goal
          </button>
        </div>
      )}
      {plan && g && plan.rows.length > 0 && (
        <details key={key(g)}>
          <summary>
            Supply chain ·{' '}
            {plan.direct.filter((r) => r.held >= r.required).length}/
            {plan.direct.length} requirements met
          </summary>
          <p className="hint">
            Held / needed · standard manual batches · stock isn’t reserved
          </p>
          {plan.rows.map((r) => (
            <div key={r.id}>
              <button
                onClick={() => locate(r)}
                className={r.held < r.required ? 'shortage' : ''}
              >
                {materialName(r.id)} · {Math.floor(r.held * 100) / 100}/
                {r.required}
              </button>
              {r.held >= r.required ? (
                '✓'
              ) : (
                <small>
                  {r.paid ? '+' + r.paid + ' · ' : ''}
                  {r.facility && !camp.buildings[r.facility]
                    ? 'Needs ' +
                      campBuildings.find((b) => b.id === r.facility)?.name
                    : r.status}
                  {r.batches > 0 && (
                    <>
                      {' '}
                      · {r.batches} {r.batches === 1 ? 'batch' : 'batches'} from{' '}
                      {Object.entries(r.inputs)
                        .map(
                          ([id, n]) => materialName(id) + ' ×' + n * r.batches,
                        )
                        .join(', ')}
                    </>
                  )}
                </small>
              )}
            </div>
          ))}
        </details>
      )}
    </section>
  );
}
