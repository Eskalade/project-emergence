import type { HumanCamp } from './campaign';
import { connected, switchGrid, type Service } from './grid';
import { projectGrid } from './settlement';

export const outputs = {
  food: 'Food',
  knowledge: 'Knowledge',
  work: 'Workshop progress',
  mechanical: 'Mechanical power',
};
export type Focus = keyof typeof outputs;
export function schedule(c: HumanCamp, focus: Focus) {
  const current = projectGrid(c);
  const priorities = c.grid?.priority ?? [];
  const options = priorities
    .slice(1)
    .filter((id) => connected(c, id))
    .map((id) => ({ id, cooling: false }));
  if (priorities.includes('cooling') && connected(c, 'cooling')) {
    for (const id of priorities)
      if (id !== 'cooling' && connected(c, id))
        options.push({ id, cooling: true });
  }
  const seen = new Set([priorities.join()]);
  const alternatives = options.flatMap(({ id, cooling }) => {
    const order = switchGrid(c, id, true);
    const trial = cooling ? switchGrid(order, 'cooling', true) : order;
    const key = trial.grid!.priority.join();
    if (seen.has(key)) return [];
    seen.add(key);
    const result = projectGrid(trial);
    const reason =
      result.trace.some((t, i) => t.food + 1e-8 < current.trace[i]!.food) ||
      result.hungry > current.hungry
        ? 'Food risk'
        : result.trace.some((t, i) => t.fab + 1e-8 < current.trace[i]!.fab)
          ? 'Fab loss'
          : result.burn > current.burn + 1e-8
            ? 'Extra fuel'
            : result[focus] <= current[focus] + 1e-8
              ? 'No gain'
              : '';
    return [{ id, cooling, priority: trial.grid!.priority, result, reason }];
  });
  const best = alternatives
    .filter((a) => !a.reason)
    .sort(
      (a, b) =>
        b.result[focus] - a.result[focus] || a.result.short - b.result.short,
    )[0];
  return { current, alternatives, best, at: c.simulationSeconds, priorities };
}
export function prioritise(
  c: HumanCamp,
  focus: Focus,
  id: Service,
  expected?: Service[],
) {
  const best = schedule(c, focus).best;
  return c.grid &&
    best?.id === id &&
    (!expected || best.priority.join() === expected.join())
    ? { ...c, grid: { ...c.grid, priority: best.priority } }
    : c;
}
