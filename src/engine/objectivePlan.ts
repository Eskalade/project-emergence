import { lane, laneJob } from './lines';
import type { HumanCamp } from './campaign';
import {
  campBuildings,
  discoveries,
  type CampResource,
  type CampBuildingId,
} from '../content/settlement';
import { products, recipes, type Product } from '../content/manufacturing';
import { launchTerms, missions } from './orbit';
import {
  campCapacity,
  campStock,
  campBuildingCost,
  canBuildCamp,
  canDiscover,
  productAvailable,
  stockPlan,
  concretePreview,
  firingPreview,
  charcoalPreview,
  limePreview,
  fibrePreview,
} from './settlement';

type Cost = Partial<Record<CampResource, number>>;
export type Need = {
  id: CampResource;
  held: number;
  paid: number;
  required: number;
  batches: number;
  inputs: Cost;
  facility: CampBuildingId | undefined;
  status: string;
};
const productKey = (id: CampResource): id is Product =>
  products.some((p) => p === id);
function source(c: HumanCamp, id: CampResource) {
  if (productKey(id)) {
    const recipe = recipes[id];
    const job = laneJob(c, id);
    return {
      output: recipe.yield,
      inputs: recipe.inputs,
      facility: recipe.facility,
      paid: job?.product === id ? recipe.yield * job.batches : 0,
    };
  }
  switch (id) {
    case 'concrete': {
      const { output, lime, stone, wood } = concretePreview(c);
      return {
        output,
        inputs: { lime, stone, wood },
        facility: !c.buildings['human.cement_kiln']
          ? ('human.cement_kiln' as const)
          : ('human.concrete_mixer' as const),
        paid: 0,
      };
    }
    case 'bricks':
    case 'charcoal':
    case 'lime':
    case 'fibre': {
      const p =
        id === 'bricks'
          ? firingPreview(c, 1)
          : id === 'charcoal'
            ? charcoalPreview(c, 1)
            : id === 'lime'
              ? limePreview(c, 1)
              : fibrePreview(c, 1);
      const facility: CampBuildingId = (
        {
          bricks: 'human.kiln',
          charcoal: 'human.char_kiln',
          lime: 'human.lime_kiln',
          fibre: 'human.fibre_shed',
        } as const
      )[id];
      return {
        output: p.output,
        inputs: 'stone' in p ? { stone: p.stone } : { wood: p.wood },
        facility,
        paid: (id === 'bricks' ? c.firing : c[id])?.output ?? 0,
      };
    }
    default:
      return { output: 0, inputs: {}, paid: 0, facility: undefined };
  }
}
function autoStatus(c: HumanCamp, id: Product, required: number) {
  const w = c.workshop;
  const rule = w?.rules.find((r) => r.product === id);
  if (w?.paused) return 'Starts paused';
  if (w?.queue.some((j) => j.product === id)) return 'Queued · unpaid';
  if (!rule) return 'Auto off';
  if (rule.target < required)
    return 'Auto target ' + rule.target + ' below need';
  if (w?.queue.some((j) => lane(c, j.product) === lane(c, id)))
    return 'Auto after queue';
  if (laneJob(c, id)) return 'Auto after job';
  return stockPlan(c, rule).reason || 'Auto ready';
}
// Expand only newly needed batches. Shared stocks and surplus from earlier
// branches remain available to siblings. A paid job contributes once.
export function dependencies(c: HumanCamp, cost: Cost) {
  const caps = campCapacity(c);
  const rows = new Map<CampResource, Need>();
  function add(inputs: Cost, multiplier: number) {
    for (const [key, n] of Object.entries(inputs)) {
      if (!n) continue;
      const id = key as CampResource;
      const { paid, output, inputs: recipe, facility } = source(c, id);
      const row: Need = rows.get(id) ?? {
        id,
        held: campStock(c, id),
        required: 0,
        paid,
        batches: 0,
        inputs: {},
        facility,
        status: '',
      };
      rows.set(id, row);
      row.required += n * multiplier;
      const missing = row.required - row.held;
      if (missing <= 0) continue;
      const batches = output
        ? Math.max(0, Math.ceil((missing - paid) / output))
        : 0;
      row.status =
        paid > 0 && row.held + paid > caps[id]
          ? 'Make room for paid output'
          : paid >= missing
            ? 'Paid · awaiting output'
            : output > 0 && row.held + output > caps[id]
              ? 'Make room for a full batch'
              : row.required > caps[id] && caps[id] > 0
                ? 'Exceeds storage'
                : facility && !c.buildings[facility]
                  ? 'Needs facility'
                  : productKey(id)
                    ? !productAvailable(c, id)
                      ? 'Research required'
                      : autoStatus(c, id, row.required)
                    : '';
      if (batches > row.batches) {
        const extra = batches - row.batches;
        row.batches = batches;
        row.inputs = recipe;
        add(recipe, extra);
      }
    }
  }
  add(cost, 1);
  return Array.from(rows.values());
}

export function objectivePlan(c: HumanCamp) {
  const g = c.objective;
  if (!g) return;
  let name: string,
    done: boolean,
    ready: boolean,
    cost: Cost,
    reason = '';
  switch (g.kind) {
    case 'build':
      name = campBuildings.find((b) => b.id === g.id)!.name + ' ×' + g.target;
      done = (c.buildings[g.id] ?? 0) >= g.target;
      ready = canBuildCamp(c, g.id);
      cost = campBuildingCost(c, g.id);
      break;
    case 'research':
      name = discoveries.find((t) => t.id === g.id)!.name;
      cost = { knowledge: discoveries.find((t) => t.id === g.id)!.knowledge };
      done = !!c.discoveries[g.id];
      ready = canDiscover(c, g.id);
      break;
    case 'launch': {
      name = missions[g.id].name;
      done = (c.orbit?.[g.id] ?? 0) >= g.target;
      const terms = launchTerms(c, g.id);
      ready = !terms.reason;
      reason = terms.reason === 'Gather supplies' ? '' : terms.reason;
      cost = Object.fromEntries(terms.cost);
      if (c.orbit?.flight?.id === g.id) {
        reason = 'In flight · ' + Math.ceil(c.orbit.flight.remaining / 4) + 's';
        cost = {};
      }
      break;
    }
    case 'stock':
      name = g.target + ' ' + recipes[g.id].name;
      done = campStock(c, g.id) >= g.target;
      ready = false;
      cost = { [g.id]: g.target };
  }
  const rows = done ? [] : dependencies(c, cost);
  const direct = rows.filter((r) => cost[r.id]);
  return { name, done, ready, reason, rows, direct };
}
