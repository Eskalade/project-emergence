// Resource definitions for the colony economy
// These are typed, stable IDs used throughout the game

export type ResourceId =
  'nutrients' | 'energy' | 'biomass' | 'insight' | 'population';

export interface ResourceDefinition {
  id: ResourceId;
  name: string;
  description: string;
  unit: string;
  initial: number;
  min: number;
  max: number | null; // null means no upper limit
}

export const resources: Record<ResourceId, ResourceDefinition> = {
  nutrients: {
    id: 'nutrients',
    name: 'Nutrients',
    description: 'Material feedstock for growth and conversion',
    unit: 'units',
    initial: 100,
    min: 0,
    max: null,
  },
  energy: {
    id: 'energy',
    name: 'Usable Energy',
    description: 'Operating budget for production and upkeep',
    unit: 'ATP',
    initial: 50,
    min: 0,
    max: null,
  },
  biomass: {
    id: 'biomass',
    name: 'Biomass',
    description: 'Built biological material',
    unit: 'units',
    initial: 10,
    min: 0,
    max: null,
  },
  insight: {
    id: 'insight',
    name: 'Insight',
    description: 'Earned from discoveries and milestones',
    unit: 'points',
    initial: 0,
    min: 0,
    max: null,
  },
  population: {
    id: 'population',
    name: 'Population',
    description: 'Productive capacity with upkeep',
    unit: 'individuals',
    initial: 5,
    min: 0,
    max: null,
  },
};

// Derived resource properties for UI and logic
export interface ResourceStats {
  current: number;
  changePerSecond: number;
  changePerMinute: number;
  projectedTimeToTarget: number | null; // null if impossible or undefined
}

export function calculateResourceStats(
  current: number,
  productionPerSecond: number,
  consumptionPerSecond: number,
  target: number,
): ResourceStats {
  const netPerSecond = productionPerSecond - consumptionPerSecond;
  const netPerMinute = netPerSecond * 60;

  let projectedTime: number | null = null;
  if (netPerSecond !== 0) {
    const difference = target - current;
    if (
      (netPerSecond > 0 && difference > 0) ||
      (netPerSecond < 0 && difference < 0)
    ) {
      projectedTime = Math.abs(difference / netPerSecond);
    }
  }

  return {
    current,
    changePerSecond: netPerSecond,
    changePerMinute: netPerMinute,
    projectedTimeToTarget: projectedTime,
  };
}
