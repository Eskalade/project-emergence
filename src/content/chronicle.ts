import type { DiscoveryId } from './settlement';

export const causes = {
  firstLean:
    'Food production fell short for ten seconds. The village began tracking its stores.',
  lean: 'A second deficit followed a recovery. Households compared their reserves.',
  prepared: 'The village finished preserving food before the next lean season.',
  surplus:
    'Farmers sustained a surplus for a minute. Other hands could focus on a single craft.',
  partners:
    'Two trading partners supplied the village. Workers could specialise.',
  outage:
    'A Fab lost grid power for ten seconds. The engineers proposed a larger buffer.',
  generation:
    'The grid generated power for a minute. Engineers proposed storing the surplus.',
  regrowth: 'A cut stand recovered. Woodcutters marked plots for rotation.',
  stewardship:
    'Two Wood Camps shared a minute of forestry work. Crews planned alternating cuts.',
  river:
    'A river changed course beside the village. The new bank is ready for a use.',
  trade:
    'All three merchants have delivered cargo. The village now trades across the valley.',
  library:
    'A local press supplied a village with a Library. Local books reached the stacks.',
  smoke:
    'Fuel smoke lingered after two minutes of firing the engines. Residents recorded the haze.',
  grid: 'A running Fab drew on the grid for two minutes. Computation became routine.',
} as const;
export type Cause = keyof typeof causes;
export const lessons = [
  {
    id: 'human.reserve_planning',
    paths: ['prepared', 'lean'],
    hint: 'Finish preserving Food or weather two 10s deficits with 10s of recovery between.',
  },
  {
    id: 'human.specialisation',
    paths: ['surplus', 'partners'],
    hint: 'Keep a staffed Farm and a Food surplus for 60s or receive goods from two partners.',
  },
  {
    id: 'human.rotational_forestry',
    paths: ['regrowth', 'stewardship'],
    hint: 'Let a coppiced stand recover or run two Wood Camps with two Woodcutters for 60s.',
  },
  {
    id: 'human.grid_storage',
    paths: ['generation', 'outage'],
    hint: 'Generate electricity for 60s or experience a 10s Fab outage.',
  },
] as const satisfies readonly {
  id: DiscoveryId;
  paths: readonly Cause[];
  hint: string;
}[];
export const rivers = {
  farms: { name: 'Farmland', effect: '+15% Food from Farmers' },
  mill: { name: 'Watermill', effect: '+0.25 Mechanical Power/s without fuel' },
  marsh: { name: 'Wetland', effect: '+0.2 Food/s per Forager' },
} as const;
export type River = keyof typeof rivers;
export const replanCost = 30;
