import type { CampResource } from './settlement';
export type EventStock = Partial<Record<CampResource, number>>;
export interface CampEventChoice {
  id: string;
  name: string;
  cost: EventStock;
  gain: EventStock;
  delayMs?: number;
  delayedGain?: EventStock;
}
export interface CampEventDefinition {
  id: string;
  title: string;
  text: string;
  job?: 'foraging' | 'woodcutting' | 'observing';
  building?: 'human.stone_camp' | 'human.hearth' | 'human.granary';
  village?: boolean;
  gain?: EventStock;
  choices?: CampEventChoice[];
}
export const campEvents: CampEventDefinition[] = [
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
    id: 'human.leaning_season',
    title: 'A leaning season',
    text: 'The ground leans heavy with use: take now, or let the land recover.',
    job: 'foraging',
    village: true,
    choices: [
      {
        id: 'harvest',
        name: 'Harvest richly now',
        cost: {},
        gain: { food: 24 },
        delayMs: 90000,
        delayedGain: { food: -12 },
      },
      {
        id: 'rotate',
        name: 'Rotate the grounds',
        cost: { food: 6 },
        gain: { wood: 10, stone: 6 },
        delayMs: 90000,
        delayedGain: { food: 18 },
      },
    ],
  },
];
