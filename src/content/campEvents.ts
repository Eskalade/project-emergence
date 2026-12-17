import type { CampResource } from './settlement';
export type EventStock = Partial<Record<CampResource, number>>;
// Permanent capabilities the village earns through projects, not discoveries.
// They persist on the camp and modify ongoing yields.
export const campCapabilities = [
  { id: 'irrigation', name: 'Irrigation' } as const,
] satisfies readonly { id: string; name: string }[];
export type CampCapabilityId = (typeof campCapabilities)[number]['id'];
export function capabilityName(id: string): string {
  return campCapabilities.find((c) => c.id === id)?.name ?? id;
}
export interface CampEventChoice {
  id: string;
  name: string;
  cost: EventStock;
  gain: EventStock;
  delayMs?: number;
  delayedGain?: EventStock;
  // Unlock a permanent capability when the scheduled project completes, rather
  // than paying an immediate resource gain. Recorded on the camp as progress.
  grant?: CampCapabilityId;
}
export type CampJob = 'foraging' | 'woodcutting' | 'observing' | 'farming';
export interface CampEventDefinition {
  id: string;
  title: string;
  text: string;
  job?: CampJob;
  building?: 'human.stone_camp' | 'human.hearth' | 'human.granary';
  village?: boolean;
  // Only offer while the village's food cannot meet demand (the dry stretch
  // that makes the project worthwhile), not merely when farms exist.
  dry?: boolean;
  // A project the village commits to once; it never reappears after it resolves.
  once?: boolean;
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
  {
    id: 'human.irrigation_project',
    title: 'Open irrigation channels',
    text: 'Your farms lean on the seasons. With spare wood and stone you could open channels to hold the river\x27s bounty through the dry stretch \u2014 a project, not a quick harvest.',
    job: 'farming',
    village: true,
    dry: true,
    once: true,
    choices: [
      {
        id: 'open',
        name: 'Open the channels',
        cost: { wood: 40, stone: 32 },
        gain: {},
        delayMs: 80000,
        grant: 'irrigation',
      },
    ],
  },
];
