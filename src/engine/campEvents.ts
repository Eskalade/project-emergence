import type { HumanCamp } from './campaign';
import type { CampResource } from '../content/settlement';
import {
  campEvents,
  campCapabilities,
  capabilityName,
  type EventStock,
  type CampCapabilityId,
} from '../content/campEvents';
import { CAMP } from '../content/settlement';
export interface CampEventState {
  version: 1;
  rng: number;
  untilMs: number;
  last: string | null;
  sequence: number;
  pending: { id: string; sequence: number } | null;
  resolved: Record<string, number>;
  delayed: {
    at: number;
    event: string;
    gain: EventStock;
    grant?: CampCapabilityId;
  } | null;
}
const safe = Number.MAX_SAFE_INTEGER;
const nextRandom = (rng: number) =>
  (Math.imul(rng, 1664525) + 1013904223) >>> 0;
export function validCampEvents(value: unknown): value is CampEventState {
  const record = (v: unknown): v is Record<string, unknown> =>
    typeof v === 'object' && v !== null && !Array.isArray(v);
  const integer = (v: unknown): v is number =>
    typeof v === 'number' && Number.isSafeInteger(v) && v >= 0 && v <= safe;
  const known = (v: unknown) =>
    typeof v === 'string' && campEvents.some((e) => e.id === v);
  const eventStock = (v: unknown): v is Record<CampResource, number> =>
    record(v) &&
    Object.values(v).every((n) => typeof n === 'number' && Number.isFinite(n));
  if (
    !record(value) ||
    value.version !== 1 ||
    !integer(value.rng) ||
    value.rng > 0xffffffff ||
    !integer(value.untilMs) ||
    value.untilMs > 100000 ||
    value.untilMs % 250 !== 0 ||
    !integer(value.sequence) ||
    (value.last !== null && !known(value.last)) ||
    !record(value.resolved) ||
    !Object.values(value.resolved).every(integer)
  )
    return false;
  const pending = value.pending;
  const delayed = value.delayed ?? null;
  return (
    (pending === null ||
      (record(pending) &&
        known(pending.id) &&
        integer(pending.sequence) &&
        pending.sequence > 0 &&
        pending.sequence <= value.sequence &&
        !!campEvents.find((e) => e.id === pending.id)?.choices)) &&
    (delayed === null ||
      (record(delayed) &&
        typeof delayed.at === 'number' &&
        Number.isFinite(delayed.at) &&
        delayed.at >= 0 &&
        known(delayed.event) &&
        eventStock(delayed.gain) &&
        (!delayed.grant ||
          (typeof delayed.grant === 'string' &&
            campCapabilities.some((c) => c.id === delayed.grant)))))
  );
}
function log(camp: HumanCamp, message: string): HumanCamp {
  return {
    ...camp,
    history: [
      ...(camp.history ?? []),
      { message, kind: 'habitat' as const, time: camp.simulationSeconds },
    ].slice(-60),
  };
}
function give(
  camp: HumanCamp,
  gain: EventStock,
  caps: Record<CampResource, number>,
) {
  const resources = { ...camp.resources },
    actual: EventStock = {};
  for (const id of Object.keys(gain) as CampResource[]) {
    const amount = Math.min(
      gain[id]!,
      Math.max(0, caps[id] - (resources[id] ?? 0)),
    );
    resources[id] = (resources[id] ?? 0) + amount;
    actual[id] = amount;
  }
  return { camp: { ...camp, resources }, actual };
}
export function eventGainText(gain: EventStock) {
  return (
    Object.entries(gain)
      .filter(([, n]) => n! > 0)
      .map(([id, n]) => `+${n} ${id}`)
      .join(', ') || 'Storage full; nothing added'
  );
}
export function eventStockText(stock: EventStock) {
  return (
    Object.entries(stock)
      .filter(([, n]) => n! !== 0)
      .map(([id, n]) => `${n > 0 ? '+' : ''}${n} ${id}`)
      .join(', ') || 'No effect'
  );
}
function applyEventStock(
  camp: HumanCamp,
  stock: EventStock,
  caps: Record<CampResource, number>,
) {
  const resources = { ...camp.resources },
    actual: EventStock = {};
  for (const id of Object.keys(stock) as CampResource[]) {
    const want = stock[id]!,
      current = (resources[id] ?? 0) as number;
    if (want > 0) {
      // Cap new gains at capacity, matching give; never delete a prior holding.
      const added = Math.min(want, Math.max(0, caps[id] - current));
      resources[id] = current + added;
      actual[id] = added;
    } else if (want < 0) {
      // A drain floors at zero so it never removes an older, unrelated stock.
      const drained = Math.min(current, -want);
      resources[id] = current - drained;
      actual[id] = -drained;
    }
  }
  return { camp: { ...camp, resources }, actual };
}
// A project is offered only while the village's own foraging and farming cannot
// meet demand: the dry stretch that makes holding the river worthwhile.
function foodUnderPressure(camp: HumanCamp): boolean {
  const demand = camp.resources.population * CAMP.foodPerPerson;
  if (demand <= 0) return false;
  const produced =
    camp.workers.foraging * CAMP.foragingPerWorker +
    camp.workers.farming * CAMP.farmingPerWorker;
  return produced < demand;
}
// A once-only project never reappears after the village has committed to it.
function projectResolved(state: CampEventState, id: string): boolean {
  const prefix = `${id}/`;
  return Object.keys(state.resolved).some((key) => key.startsWith(prefix));
}
// Record a project's completed capability on the camp as settlement progress.
function grantCapability(camp: HumanCamp, id: CampCapabilityId): HumanCamp {
  if (!camp.settlementProgress?.[id])
    return {
      ...camp,
      settlementProgress: {
        ...(camp.settlementProgress ?? {
          revealedDiscoveries: {},
          populationPeak: 0,
          villageEstablished: true,
        }),
        [id]: true,
      },
    };
  return camp;
}
export function advanceCampEvents(
  camp: HumanCamp,
  caps: Record<CampResource, number>,
): HumanCamp {
  let state = camp.worldEvents ?? {
    version: 1 as const,
    rng: 3141592653,
    untilMs: 90000,
    last: null,
    sequence: 0,
    pending: null,
    resolved: {},
    delayed: null,
  };
  // A scheduled project outcome lands on its own clock, independent of the next
  // opportunity, once the simulation has reached its due moment.
  if (
    state.delayed &&
    camp.simulationSeconds * 1000 + 1e-6 >= state.delayed.at
  ) {
    const event = campEvents.find((e) => e.id === state.delayed!.event);
    const completed = { ...camp, worldEvents: { ...state, delayed: null } };
    if (state.delayed.grant)
      return log(
        grantCapability(completed, state.delayed.grant),
        `${event?.title ?? 'The project'}: ${capabilityName(
          state.delayed.grant,
        )} unlocked.`,
      );
    const applied = applyEventStock(completed, state.delayed.gain, caps);
    return log(
      applied.camp,
      `${event?.title ?? 'The lean'}: ${eventStockText(applied.actual)}`,
    );
  }
  const untilMs = Math.max(0, state.untilMs - 250);
  if (untilMs > 0 || state.sequence >= safe)
    return { ...camp, worldEvents: { ...state, untilMs } };
  const pool = campEvents.filter(
    (e) =>
      (!e.job || camp.workers[e.job] > 0) &&
      (!e.building || (camp.buildings[e.building] ?? 0) > 0) &&
      (!e.village || camp.settlementProgress?.villageEstablished === true) &&
      (!e.dry || foodUnderPressure(camp)) &&
      (!e.once || !projectResolved(state, e.id)) &&
      (!e.choices || !state.pending),
  );
  const variety = pool.filter((e) => e.id !== state.last),
    choices = variety.length ? variety : pool;
  let rng = nextRandom(state.rng);
  if (choices.length === 0)
    return { ...camp, worldEvents: { ...state, rng, untilMs: 60000 } };
  const event = choices[rng % choices.length]!;
  rng = nextRandom(rng);
  state = {
    ...state,
    rng,
    untilMs: 60000 + (rng % 161) * 250,
    last: event.id,
    sequence: state.sequence + 1,
  };
  if (event.choices) {
    state = { ...state, pending: { id: event.id, sequence: state.sequence } };
    return log(
      { ...camp, worldEvents: state },
      `${event.title}. A choice is available.`,
    );
  }
  const result = give(camp, event.gain!, caps);
  return log(
    { ...result.camp, worldEvents: state },
    `${event.title}. ${eventGainText(result.actual)}.`,
  );
}
export function eventChoicePreview(
  camp: HumanCamp,
  choiceId: string,
  caps: Record<CampResource, number>,
) {
  const event = campEvents.find((e) => e.id === camp.worldEvents?.pending?.id);
  const choice = event?.choices?.find((c) => c.id === choiceId);
  if (!choice) return null;
  const affordable = Object.entries(choice.cost).every(
    ([id, n]) => (camp.resources[id as CampResource] ?? 0) >= n!,
  );
  if (!affordable)
    return {
      choice,
      affordable: false,
      actual: {} as EventStock,
      camp: null,
      delayed: choice.delayedGain ?? null,
      grant: choice.grant ?? null,
    };
  const resources = { ...camp.resources };
  for (const [id, n] of Object.entries(choice.cost))
    resources[id as CampResource] = (resources[id as CampResource] ?? 0) - n!;
  const given = give({ ...camp, resources }, choice.gain, caps);
  return {
    choice,
    affordable: true,
    ...given,
    delayed: choice.delayedGain ?? null,
    grant: choice.grant ?? null,
  };
}
export function resolveCampEvent(
  camp: HumanCamp,
  sequence: number,
  choiceId: string,
  caps: Record<CampResource, number>,
): HumanCamp {
  const state = camp.worldEvents;
  if (!state?.pending || state.pending.sequence !== sequence) return camp;
  if (choiceId === 'decline')
    return log(
      { ...camp, worldEvents: { ...state, pending: null } },
      'The opportunity was declined. No supplies spent.',
    );
  const preview = eventChoicePreview(camp, choiceId, caps);
  if (!preview) return camp;
  const grants = !!preview.choice.grant;
  if (
    !preview.affordable ||
    !preview.camp ||
    (!grants && !Object.values(preview.actual).some((n) => n! > 0))
  )
    return camp;
  const key = `${state.pending.id}/${choiceId}`;
  const spent = Object.entries(preview.choice.cost)
    .map(([id, n]) => `${n} ${id}`)
    .join(', ');
  const immediate = Object.values(preview.actual).some((n) => n! > 0)
    ? eventGainText(preview.actual)
    : '';
  const delayed = preview.choice.delayMs
    ? {
        at: camp.simulationSeconds * 1000 + preview.choice.delayMs,
        event: state.pending.id,
        gain: preview.choice.delayedGain ?? {},
        ...(preview.choice.grant ? { grant: preview.choice.grant } : undefined),
      }
    : null;
  const future = delayed
    ? preview.choice.grant
      ? `unlocks ${capabilityName(preview.choice.grant)}`
      : `delayed ${eventStockText(preview.choice.delayedGain ?? {})}`
    : '';
  const detail = [spent ? `Spent ${spent}` : '', immediate, future]
    .filter((part) => part.length > 0)
    .join('; ');
  return log(
    {
      ...preview.camp,
      worldEvents: {
        ...state,
        pending: null,
        delayed,
        resolved: {
          ...state.resolved,
          [key]: Math.min(safe, (state.resolved[key] ?? 0) + 1),
        },
      },
    },
    `${preview.choice.name}. ${detail}.`,
  );
}
