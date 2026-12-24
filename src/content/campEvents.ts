import type { CampResource, CampBuildingId } from './settlement';
export type EventStock = Partial<Record<CampResource, number>>;
export interface CampEventChoice {
  id: string;
  name: string;
  cost: EventStock;
  gain: EventStock;
}
export interface CampEventDefinition {
  id: string;
  title: string;
  text: string;
  job?: 'foraging' | 'woodcutting' | 'observing';
  building?: CampBuildingId;
  village?: boolean;
  response?: 'food' | 'fuel' | 'teaching' | 'flight' | 'grid' | 'workshop';
  gain?: EventStock;
  choices?: CampEventChoice[];
}
export const campEvents: CampEventDefinition[] = [
  {
    id: 'human.lean_market',
    title: 'Thin provisions',
    text: 'Food is running low. Neighbours offer a meal or a larger delivery.',
    response: 'food',
    choices: [
      {
        id: 'meal',
        name: 'Trade firewood',
        cost: { wood: 4 },
        gain: { food: 8 },
      },
      {
        id: 'cart',
        name: 'Lend a cartload of stone',
        cost: { stone: 8 },
        gain: { food: 14 },
      },
    ],
  },
  {
    id: 'human.kiln_scraps',
    title: 'Cold furnaces',
    text: 'Low Charcoal threatens steel production. Sawyers have dry scraps to spare.',
    building: 'human.steelworks',
    response: 'fuel',
    choices: [
      {
        id: 'offcuts',
        name: 'Burn offcuts',
        cost: { lumber: 2 },
        gain: { charcoal: 4 },
      },
      {
        id: 'buy',
        name: 'Barter for fuel',
        cost: { iron: 4 },
        gain: { charcoal: 6 },
      },
    ],
  },
  {
    id: 'human.teaching_fair',
    title: 'An open lesson',
    text: 'Observers and scholars have time for a joint demonstration.',
    response: 'teaching',
    choices: [
      {
        id: 'talk',
        name: 'Host a debate',
        cost: { food: 10 },
        gain: { knowledge: 3 },
      },
      {
        id: 'models',
        name: 'Build teaching models',
        cost: { wood: 10 },
        gain: { knowledge: 4 },
      },
    ],
  },
  {
    id: 'human.downlink',
    title: 'A clear signal',
    text: 'A flight returned a data sample. Keep it for design work or for computation.',
    response: 'flight',
    choices: [
      {
        id: 'blueprints',
        name: 'Trace schematics',
        cost: { computingPower: 4 },
        gain: { designs: 2 },
      },
      {
        id: 'compute',
        name: 'Process telemetry',
        cost: { electricalPower: 6 },
        gain: { computingPower: 12 },
      },
    ],
  },
  {
    id: 'human.black_start',
    title: 'A quiet Fab',
    text: 'Low power has put chip production at risk. A reserve generator is available.',
    building: 'human.semiconductor_fab',
    response: 'grid',
    choices: [
      {
        id: 'fuel',
        name: 'Fire the generator',
        cost: { briquettes: 2 },
        gain: { electricalPower: 12 },
      },
      {
        id: 'bypass',
        name: 'Fit a bypass',
        cost: { relays: 1 },
        gain: { electricalPower: 8 },
      },
    ],
  },
  {
    id: 'human.tool_pool',
    title: 'Tools in demand',
    text: 'Several lines are busy and parts are low. A machinist offers a swap.',
    building: 'human.machine_shop',
    response: 'workshop',
    choices: [
      {
        id: 'spares',
        name: 'Strip spare bearings',
        cost: { bearings: 3 },
        gain: { parts: 2 },
      },
      {
        id: 'recast',
        name: 'Recast steel',
        cost: { steel: 2 },
        gain: { parts: 3 },
      },
    ],
  },

  {
    id: 'human.forest_larder',
    title: 'A hidden berry patch',
    text: 'Foragers return with baskets from a newly found patch.',
    job: 'foraging',
    gain: { food: 12 },
  },
  {
    id: 'human.fallen_bough',
    title: 'Wood after the wind',
    text: 'Woodcutters bring back useful timber from a fallen bough.',
    job: 'woodcutting',
    gain: { wood: 8 },
  },
  {
    id: 'human.river_gifts',
    title: 'Stones in the riverbed',
    text: 'A receding stream reveals stones close to camp.',
    building: 'human.stone_camp',
    gain: { stone: 4 },
  },
  {
    id: 'human.shared_pattern',
    title: 'An evening insight',
    text: 'An Observer connects two ideas around the fire.',
    building: 'human.hearth',
    job: 'observing',
    gain: { knowledge: 2 },
  },
  {
    id: 'human.passing_maker',
    title: 'A passing craftsperson',
    text: 'A visitor offers practical help in exchange for a meal.',
    building: 'human.hearth',
    choices: [
      {
        id: 'joinery',
        name: 'Ask for timber work',
        cost: { food: 8 },
        gain: { wood: 8 },
      },
      {
        id: 'stories',
        name: 'Exchange techniques',
        cost: { food: 8 },
        gain: { knowledge: 3 },
      },
    ],
  },
  {
    id: 'human.surplus_gathering',
    title: 'A gathering of neighbours',
    text: 'Your stored food could support an afternoon of shared work.',
    building: 'human.granary',
    choices: [
      {
        id: 'study',
        name: 'Share observations',
        cost: { food: 20 },
        gain: { knowledge: 4 },
      },
      {
        id: 'build',
        name: 'Work together',
        cost: { food: 20 },
        gain: { wood: 12 },
      },
    ],
  },

  {
    id: 'human.merchant_sample',
    title: 'A merchant leaves a sample',
    text: 'A trader offers a small sample of iron.',
    building: 'human.trading_post',
    village: true,
    gain: { iron: 2 },
  },
  {
    id: 'human.shallow_deposit',
    title: 'A seam beside the quarry',
    text: 'Stoneworkers uncover a shallow seam.',
    building: 'human.metal_works',
    village: true,
    gain: { iron: 3 },
  },
  {
    id: 'human.late_harvest',
    title: 'A late orchard harvest',
    text: 'A neighbour brings dried fruit.',
    building: 'human.drying_rack',
    village: true,
    gain: { preserved: 5 },
  },
  {
    id: 'human.offcuts',
    title: 'The sawyers salvage offcuts',
    text: 'Offcuts are joined into boards.',
    building: 'human.sawmill',
    village: true,
    gain: { lumber: 3 },
  },
];
