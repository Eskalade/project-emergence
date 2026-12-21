// Paid caravans retain these terms. Version 1 always travels to the ridge.
export const routes = {
  ridge: {
    name: 'Iron Ridge',
    input: 'food',
    price: 40,
    output: 'iron',
    yield: 4,
    seconds: 30,
  },
  forest: {
    name: 'Kiln Woods',
    input: 'stone',
    price: 24,
    output: 'charcoal',
    yield: 4,
    seconds: 24,
  },
  forge: {
    name: 'Forge Valley',
    input: 'lumber',
    price: 12,
    output: 'steel',
    yield: 6,
    seconds: 48,
  },
} as const;
export type Partner = keyof typeof routes;
export type Caravan = { loads: number; remainingMs: number } & (
  | { version: 1 }
  | { version: 2; partner: Partner }
  | { version: 3; partner: Partner; tripsLeft: number; tripMs: number }
);
export function destination(job: Caravan): Partner {
  return job.version === 1 ? 'ridge' : job.partner;
}
