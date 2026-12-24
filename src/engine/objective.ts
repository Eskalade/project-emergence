import {
  campBuildings,
  discoveries,
  type CampBuildingId,
  type DiscoveryId,
} from '../content/settlement';
import { products, type Product } from '../content/manufacturing';
import { missionIds, type Mission } from './orbit';

export type Objective =
  | { kind: 'build'; id: CampBuildingId; target: number }
  | { kind: 'research'; id: DiscoveryId }
  | { kind: 'stock'; id: Product; target: number }
  | { kind: 'launch'; id: Mission; target: number };

export function validObjective(value: unknown): value is Objective {
  const g = value as Objective;
  if (!g || typeof g.id !== 'string') return false;
  if (g.kind === 'research') return discoveries.some((t) => t.id === g.id);
  if (!Number.isSafeInteger(g.target) || g.target < 1) return false;
  switch (g.kind) {
    case 'build':
      return campBuildings.some(
        (b) => b.id === g.id && (!b.maxCount || g.target <= b.maxCount),
      );
    case 'stock':
      return products.includes(g.id);
    case 'launch':
      return (
        missionIds.includes(g.id) &&
        (!(g.id === 'moon' || g.id === 'mars') || g.target === 1)
      );
    default:
      return false;
  }
}
