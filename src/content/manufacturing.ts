import type { CampBuildingId, CampResource, DiscoveryId } from './settlement';

export const products = [
  'iron',
  'lumber',
  'steel',
  'parts',
  'paper',
  'books',
  'instruments',
  'briquettes',
  'bearings',
  'rails',
  'motors',
] as const;
export type Product = (typeof products)[number];
export interface ManufacturingOrder {
  version: 1;
  product: Product;
  batches: 1 | 5 | 25;
  powered: boolean;
  workLeft: number;
}
interface Recipe {
  name: string;
  facility: CampBuildingId;
  discovery: DiscoveryId;
  inputs: Partial<Record<CampResource, number>>;
  yield: number;
  work: number;
  power: number;
  use: string;
}
// Version 1 orders refer to these fixed terms. Preserve them if later balancing changes prices.
export const recipes: Record<Product, Recipe> = {
  briquettes: {
    name: 'Briquettes',
    facility: 'human.fuel_press',
    discovery: 'human.fuel_pressing',
    inputs: { charcoal: 2 },
    yield: 8,
    work: 12,
    power: 4,
    use: 'Fire backup generators or prepay express freight.',
  },
  bearings: {
    name: 'Bearings',
    facility: 'human.machine_shop',
    discovery: 'human.precision_turning',
    inputs: { parts: 2, steel: 1 },
    yield: 6,
    work: 18,
    power: 6,
    use: 'Fit factories, generators and electric motors.',
  },
  rails: {
    name: 'Rails',
    facility: 'human.rolling_mill',
    discovery: 'human.rail_rolling',
    inputs: { steel: 4, lumber: 2 },
    yield: 8,
    work: 18,
    power: 6,
    use: 'Lay track for freight stations.',
  },
  motors: {
    name: 'Motors',
    facility: 'human.factory',
    discovery: 'human.electric_drives',
    inputs: { bearings: 2, parts: 2, iron: 2 },
    yield: 3,
    work: 24,
    power: 8,
    use: 'Equip motor halls, refrigerated stores and assembly lines.',
  },
  paper: {
    name: 'Paper',
    facility: 'human.paper_mill',
    discovery: 'human.papermaking',
    inputs: { wood: 10 },
    yield: 12,
    work: 12,
    power: 4,
    use: 'Build Schools and Presses, print Books or supply Clinics and Societies.',
  },
  books: {
    name: 'Books',
    facility: 'human.printing_press',
    discovery: 'human.printing',
    inputs: { paper: 6, wood: 2 },
    yield: 4,
    work: 18,
    power: 6,
    use: 'Build Universities, Clinics, Scientific Societies and Laboratories.',
  },
  instruments: {
    name: 'Instruments',
    facility: 'human.instrument_works',
    discovery: 'human.engineering',
    inputs: { parts: 2, steel: 1 },
    yield: 4,
    work: 24,
    power: 8,
    use: 'Equip Laboratories or Calibration Benches.',
  },
  iron: {
    name: 'Iron',
    facility: 'human.metal_works',
    discovery: 'human.ore_dressing',
    inputs: { stone: 10, charcoal: 1 },
    yield: 8,
    work: 12,
    power: 0,
    use: 'Build a Sawmill or Steelworks, or refine into Steel.',
  },
  lumber: {
    name: 'Lumber',
    facility: 'human.sawmill',
    discovery: 'human.sawmilling',
    inputs: { wood: 12 },
    yield: 8,
    work: 12,
    power: 4,
    use: 'Frame housing, workshops and factories.',
  },
  steel: {
    name: 'Steel',
    facility: 'human.steelworks',
    discovery: 'human.steelmaking',
    inputs: { iron: 4, charcoal: 2 },
    yield: 6,
    work: 18,
    power: 0,
    use: 'Build Machine Shops or cut Machine Parts.',
  },
  parts: {
    name: 'Machine Parts',
    facility: 'human.machine_shop',
    discovery: 'human.machine_tools',
    inputs: { steel: 4, lumber: 4 },
    yield: 4,
    work: 24,
    power: 8,
    use: 'Spend parts on Tool Factories or Instrument Works.',
  },
};
export function orderTerms(
  product: Product,
  batches: ManufacturingOrder['batches'],
  powered: boolean,
) {
  const recipe = recipes[product];
  // A production run shares setup. Materials and output remain per batch.
  const runs = { 1: 1, 5: 3, 25: 8 }[batches];
  const power = powered ? recipe.power * runs : 0;
  const inputs = {
    ...recipe.inputs,
    ...(powered ? { mechanicalPower: power } : {}),
  };
  return {
    cost: (Object.entries(inputs) as [CampResource, number][]).map(
      ([key, n]) => [key, key === 'mechanicalPower' ? n : n * batches] as const,
    ),
    output: recipe.yield * batches,
    power,
    work: (recipe.work * runs) / (powered ? 3 : 1),
  };
}

export const queueLimit = 4;
export type PlannedOrder = Pick<
  ManufacturingOrder,
  'product' | 'powered' | 'batches'
>;
export type StockRule = { product: Product; target: number; reserve: boolean };
export type Workshop = {
  version: 1;
  queue: PlannedOrder[];
  rules: StockRule[];
  paused: boolean;
};
