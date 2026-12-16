export const CAMP = {
  stepMs: 250,
  foodPerPerson: 0.1,
  foragingPerWorker: 0.4,
  farmingPerWorker: 0.65,
  woodPerWorker: 0.25,
  improvedWoodPerWorker: 0.4,
  stonePerWorker: 0.16,
  observingPerWorker: 0.08,
  studyingPerWorker: 0.16,
  foodCap: 120,
  granaryFoodCap: 300,
  woodCap: 100,
  stoneCap: 80,
  knowledgeCap: 50,
  arrivalMs: 45000,
  arrivalFood: 10,
  baseHousing: 6,
  shelterHousing: 2,
  costGrowth: 1.15,
} as const;
export type CampResource = 'food' | 'wood' | 'stone' | 'knowledge';
export type CampJob =
  | 'foraging'
  | 'woodcutting'
  | 'stoneworking'
  | 'farming'
  | 'observing'
  | 'studying';
export const campJobs: { id: CampJob; name: string }[] = [
  { id: 'foraging', name: 'Foragers' },
  { id: 'woodcutting', name: 'Woodcutters' },
  { id: 'stoneworking', name: 'Stoneworkers' },
  { id: 'farming', name: 'Farmers' },
  { id: 'observing', name: 'Observer' },
  { id: 'studying', name: 'Study' },
];
export type CampBuildingId =
  | 'human.shelter'
  | 'human.wood_camp'
  | 'human.hearth'
  | 'human.stone_camp'
  | 'human.farm'
  | 'human.granary'
  | 'human.workshop'
  | 'human.meeting_hall';
export type DiscoveryId =
  | 'human.stoneworking'
  | 'human.cultivation'
  | 'human.toolmaking'
  | 'human.food_storage'
  | 'human.cooperation';
export interface CampBuilding {
  id: CampBuildingId;
  name: string;
  wood: number;
  stone?: number;
  effect: string;
  maxCount?: number;
  costGrowth?: number;
  discovery?: DiscoveryId;
}
export const campBuildings: CampBuilding[] = [
  { id: 'human.shelter', name: 'Shelter', wood: 12, effect: '+2 housing' },
  {
    id: 'human.wood_camp',
    name: 'Wood Camp',
    wood: 10,
    effect: 'Woodcutters: 0.25 → 0.40 wood/s',
    maxCount: 1,
  },
  {
    id: 'human.hearth',
    name: 'Hearth',
    wood: 8,
    effect:
      '+1 Observer slot · 0.08 Knowledge/s when staffed · Knowledge storage 50 / 75 / 100',
    maxCount: 3,
    costGrowth: 2.5,
  },
  {
    id: 'human.stone_camp',
    name: 'Stone Camp',
    wood: 15,
    effect: '+2 Stoneworker slots · 0.16 Stone/s each',
    discovery: 'human.stoneworking',
  },
  {
    id: 'human.farm',
    name: 'Farm',
    wood: 18,
    stone: 6,
    effect: '+2 Farmer slots · 0.65 Food/s each',
    discovery: 'human.cultivation',
  },
  {
    id: 'human.granary',
    name: 'Granary',
    wood: 16,
    stone: 8,
    effect: 'Food storage: 120 → 300',
    maxCount: 1,
    discovery: 'human.food_storage',
  },
  {
    id: 'human.workshop',
    name: 'Workshop',
    wood: 24,
    stone: 12,
    effect: '1 Study slot · 0.16 Knowledge/s when staffed',
    maxCount: 1,
    discovery: 'human.toolmaking',
  },
  {
    id: 'human.meeting_hall',
    name: 'Meeting Hall',
    wood: 30,
    stone: 20,
    effect: 'Establish a village: 8 people, food work and a food surplus',
    maxCount: 1,
    discovery: 'human.cooperation',
  },
];
export const discoveries: {
  id: DiscoveryId;
  name: string;
  knowledge: number;
  effect: string;
}[] = [
  {
    id: 'human.stoneworking',
    name: 'Stoneworking',
    knowledge: 3,
    effect: 'Unlock Stone Camps and Stoneworkers',
  },
  {
    id: 'human.cultivation',
    name: 'Cultivation',
    knowledge: 6,
    effect: 'Unlock Farms: more food from fewer workers',
  },
  {
    id: 'human.toolmaking',
    name: 'Toolmaking',
    knowledge: 8,
    effect: 'Unlock a Workshop for faster study',
  },
  {
    id: 'human.food_storage',
    name: 'Food Storage',
    knowledge: 5,
    effect: 'Unlock a Granary for a larger food buffer',
  },
  {
    id: 'human.cooperation',
    name: 'Cooperation',
    knowledge: 8,
    effect: 'Unlock a Meeting Hall to establish your village',
  },
];
