export const CAMP = {
  stepMs: 250,
  foodPerPerson: 0.1,
  foragingPerWorker: 0.4,
  woodPerWorker: 0.25,
  improvedWoodPerWorker: 0.4,
  foodCap: 120,
  woodCap: 100,
  arrivalMs: 45000,
  arrivalFood: 10,
  baseHousing: 6,
  shelterHousing: 2,
  costGrowth: 1.15,
} as const;
export type CampBuildingId = 'human.shelter' | 'human.wood_camp';
export interface CampBuilding {
  id: CampBuildingId;
  name: string;
  wood: number;
  effect: string;
  maxCount?: number;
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
];
