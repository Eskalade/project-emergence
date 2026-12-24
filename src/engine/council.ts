import type { HumanCamp } from './campaign';

export const horizon = 60;
const limit = 10;
interface Call {
  at: number;
  food: number;
  people: number;
}
interface Result extends Call {
  actualFood: number;
  actualPeople: number;
}
export interface Council {
  version: 1;
  pending: Call;
  history: Result[];
}
export function recordCall(c: HumanCamp, pending: Call): HumanCamp {
  const old = c.council;
  const history =
    old && old.pending.at + horizon === pending.at
      ? [
          ...old.history,
          {
            ...old.pending,
            actualFood: c.resources.food,
            actualPeople: c.resources.population,
          },
        ].slice(-limit)
      : [];
  return { ...c, council: { version: 1, pending, history } };
}
const food = (x: number) => Number.isFinite(x) && x >= 0;
const people = (x: number) => Number.isSafeInteger(x) && x >= 1;
function validCall(p: Call, at: number) {
  return (
    !!p && p.at === at && at >= horizon && food(p.food) && people(p.people)
  );
}
export function validCouncil(value: unknown, now: number) {
  const c = value as Council;
  const at = Math.floor(now / horizon) * horizon;
  return (
    c?.version === 1 &&
    validCall(c.pending, at) &&
    Array.isArray(c.history) &&
    c.history.length <= limit &&
    c.history.every(
      (p, i) =>
        validCall(p, at - (c.history.length - i) * horizon) &&
        food(p.actualFood) &&
        people(p.actualPeople),
    )
  );
}
