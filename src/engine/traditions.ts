import { credits } from './heritage';
import type { HumanCamp } from './campaign';
import type { DiscoveryId } from '../content/settlement';

interface Tradition {
  name: string;
  tech: readonly DiscoveryId[];
  milestone: string;
  earned: (c: HumanCamp) => boolean;
  effect: string;
}
export const traditions = {
  teaching: {
    name: 'Teaching circles',
    tech: ['human.oral_tradition', 'human.apprenticeship'],
    milestone: 'Establish a village',
    earned: (c) => !!c.settlementProgress?.villageEstablished,
    effect: '+0.06 Knowledge/s per Observer paired with a Study worker',
  },
  crocks: {
    name: 'Sealed crocks',
    tech: ['human.pottery', 'human.fermentation'],
    milestone: 'Preserve food or record two lean periods',
    earned: (c) =>
      c.chronicle?.records.prepared !== undefined ||
      c.chronicle?.records.lean !== undefined,
    effect: 'Preserve food without Wood, even in Cellars',
  },
  foundry: {
    name: 'Closed furnaces',
    tech: ['human.shared_measures', 'human.steelmaking'],
    milestone: 'Produce 8 Machine Parts',
    earned: (c) => (c.produced.parts ?? 0) >= 8,
    effect: 'Recover 1 Charcoal per Steel batch on delivery, up to storage',
  },
  exchange: {
    name: 'Through freight',
    tech: ['human.railways', 'human.telegraphy'],
    milestone: 'Receive goods from all three partners',
    earned: (c) => c.chronicle?.records.trade !== undefined,
    effect: 'Express rail uses 1 Briquette per trip instead of 2',
  },
  tables: {
    name: 'Reference tables',
    tech: ['human.written_records', 'human.mathematics'],
    milestone: 'Print Books with a Library',
    earned: (c) => c.chronicle?.records.library !== undefined,
    effect:
      'Library + School double Design speed. Flight tasks cost no Designs.',
  },
  survey: {
    name: 'Planetary atlas',
    tech: ['human.engineering', 'human.deep_space'],
    milestone: 'Complete the Mars mission and all three scans',
    earned: (c) => !!c.orbit?.mars && c.works?.scans?.length === 3,
    effect: 'Extend the focused survey bonus to all three sites',
  },
} as const satisfies Record<string, Tradition>;
export type TraditionId = keyof typeof traditions;
export const traditionIds = Object.keys(traditions) as TraditionId[];
export function earned(c: HumanCamp, id: TraditionId) {
  const t = traditions[id];
  return (
    !!c.settlementProgress?.villageEstablished &&
    t.tech.every((k) => c.discoveries[k]) &&
    t.earned(c)
  );
}
export const switchCost = 12;
export function adopt(
  c: HumanCamp,
  id: TraditionId,
  redeem = false,
): HumanCamp {
  if (redeem && (!c.tradition || credits(c.heritage) < 1)) return c;
  const cost = c.tradition && !redeem ? switchCost : 0;
  if (
    !Object.hasOwn(traditions, id) ||
    !earned(c, id) ||
    id === c.tradition ||
    c.resources.knowledge < cost
  )
    return c;
  return {
    ...c,
    ...(redeem && c.heritage
      ? { heritage: { ...c.heritage, spent: c.heritage.spent + 1 } }
      : {}),
    tradition: id,
    resources: { ...c.resources, knowledge: c.resources.knowledge - cost },
    history: [
      ...(c.history ?? []),
      {
        kind: 'milestone' as const,
        time: c.simulationSeconds,
        message: traditions[id].name + ' adopted · ' + traditions[id].effect,
      },
    ].slice(-60),
  };
}
