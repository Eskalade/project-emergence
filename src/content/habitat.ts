// Gameplay abstractions, not measured biological rates. See docs/RESEARCH.md.
export const tidalPhases = [
  {
    id: 'incoming',
    name: 'Incoming tide',
    cue: 'Fresh nutrients are arriving. Gather while supply is strong.',
    gather: 3,
    discovery: 0.65,
    cost: 1,
  },
  {
    id: 'calm',
    name: 'Calm water',
    cue: 'Stable water favours exploration.',
    gather: 1,
    discovery: 1,
    cost: 1,
  },
  {
    id: 'receding',
    name: 'Receding tide',
    cue: 'Exposed pockets offer discoveries, but expeditions cost more.',
    gather: 0.25,
    discovery: 1.8,
    cost: 1.5,
  },
] as const;
export const expedition = {
  nutrients: 0.3,
  energy: 0.12,
  insight: 0.16,
  gatherNutrients: 0.5,
  gatherEnergy: 0.18,
  teamLimit: 4,
  decisionMs: 5000,
};
export type ForageAction = 'gather' | 'mixed' | 'explore';
export type ForageGoal = 'steady' | 'discovery' | 'reserves';
export const actions: ForageAction[] = ['gather', 'mixed', 'explore'];

export type TidePhaseId = (typeof tidalPhases)[number]['id'];
export const surveyEffortRequired = 8; // Paid explorer-seconds; provisional balance.
export const fieldSurveys = [
  {
    phase: 'incoming',
    name: 'Nutrient pulse mapped',
    detail: 'Trace the fresh nutrient pulse.',
  },
  {
    phase: 'calm',
    name: 'Sheltered currents charted',
    detail: 'Find stable routes through the pool.',
  },
  {
    phase: 'receding',
    name: 'Exposed shelf surveyed',
    detail: 'Locate pockets revealed by receding water.',
  },
] as const;
export const lagoonProjectCost = {
  nutrients: 80,
  energy: 40,
  biomass: 5,
} as const;
export const lagoonPhases = tidalPhases.map((phase) => ({
  ...phase,
  gather: phase.id === 'incoming' ? 1.5 : phase.id === 'calm' ? 1.25 : 1,
  discovery: 0.8,
  cost: 0.75,
}));
