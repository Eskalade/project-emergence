import { activeOrders } from './lines';
import type { HumanCamp } from './campaign';
import { CAMP, type CampResource } from '../content/settlement';
import { campEvents, type EventStock } from '../content/campEvents';
export interface CampEventState {
  version: 1;
  rng: number;
  untilMs: number;
  last: string | null;
  sequence: number;
  pending: { id: string; sequence: number } | null;
  resolved: Record<string, number>;
}
const safe = Number.MAX_SAFE_INTEGER;
const BASELINE: Partial<Record<CampResource, number>> = {
  food: CAMP.foodCap,
  wood: CAMP.woodCap,
  stone: CAMP.stoneCap,
  knowledge: CAMP.knowledgeCap,
};
// Each resource's windfall scales with how far its storage has outpaced its
// base size, so a granary, storeyard or archive makes the same opportunity
// worth more without ever shrinking it below the original amount.
const gainScale = (
  caps: Record<CampResource, number>,
  id: CampResource,
): number => {
  const base = BASELINE[id];
  return base && caps[id]! > base ? caps[id]! / base : 1;
};
const nextRandom = (rng: number) =>
  (Math.imul(rng, 1664525) + 1013904223) >>> 0;
export function validCampEvents(value: unknown): value is CampEventState {
  const record = (v: unknown): v is Record<string, unknown> =>
    typeof v === 'object' && v !== null && !Array.isArray(v);
  const integer = (v: unknown): v is number =>
    typeof v === 'number' && Number.isSafeInteger(v) && v >= 0 && v <= safe;
  const known = (v: unknown) =>
    typeof v === 'string' && campEvents.some((e) => e.id === v);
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
  return (
    pending === null ||
    (record(pending) &&
      known(pending.id) &&
      integer(pending.sequence) &&
      pending.sequence > 0 &&
      pending.sequence <= value.sequence &&
      !!campEvents.find((e) => e.id === pending.id)?.choices)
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
      Math.round(gain[id]! * gainScale(caps, id)),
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
  };
  const untilMs = Math.max(0, state.untilMs - 250);
  if (untilMs > 0 || state.sequence >= safe)
    return { ...camp, worldEvents: { ...state, untilMs } };
  const village = camp.settlementProgress?.villageEstablished;
  const stock = (k: CampResource) => camp.resources[k] ?? 0;
  const fits = (gain: EventStock) =>
    Object.keys(gain).some(
      (key) => stock(key as CampResource) < caps[key as CampResource],
    );
  const pressures = {
    food: stock('food') < Math.min(20, caps.food / 4) && !stock('preserved'),
    fuel: stock('charcoal') < 4 && !camp.charcoal,
    teaching:
      camp.discoveries['human.oral_tradition'] &&
      camp.workers.observing &&
      camp.workers.studying &&
      stock('knowledge') < caps.knowledge / 2,
    flight:
      !!camp.orbit?.flight && !!camp.discoveries['human.computer_aided_design'],
    grid: stock('electricalPower') < 5,
    workshop: activeOrders(camp).length >= 2 && stock('parts') < 4,
  };
  const pool = campEvents.filter(
    (e) =>
      (!e.village || village) &&
      (!e.response || (village && pressures[e.response])) &&
      // The Meeting Hall lets the village redirect a full windfall to a store
      // with headroom. Earlier villages keep the original seeded draws.
      (!village ||
        (!e.choices && !camp.buildings['human.meeting_hall']) ||
        (e.choices
          ? e.choices.some(
              (a) =>
                fits(a.gain) &&
                Object.entries(a.cost).every(
                  ([k, n]) => stock(k as CampResource) >= n!,
                ),
            )
          : fits(e.gain!))) &&
      (!e.job || camp.workers[e.job] > 0) &&
      (!e.building || (camp.buildings[e.building] ?? 0) > 0) &&
      (!e.choices || !state.pending),
  );
  const variety = pool.filter((e) => e.id !== state.last),
    responsive = variety.filter((e) => e.response);
  // A pending choice owns its token until resolved. Leave room for ordinary
  // events between two responses, even under sustained pressure.
  const lastResponse = campEvents.find((e) => e.id === state.last)?.response;
  const ordinary = variety.filter((e) => !e.response);
  const choices =
    responsive.length && !lastResponse
      ? responsive
      : ordinary.length
        ? ordinary
        : variety.length
          ? variety
          : pool;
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
    return { choice, affordable: false, actual: {} as EventStock, camp: null };
  const resources = { ...camp.resources };
  for (const [id, n] of Object.entries(choice.cost))
    resources[id as CampResource] = (resources[id as CampResource] ?? 0) - n!;
  return {
    choice,
    affordable: true,
    ...give({ ...camp, resources }, choice.gain, caps),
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
  if (
    !preview?.affordable ||
    !preview.camp ||
    !Object.values(preview.actual).some((n) => n! > 0)
  )
    return camp;
  const key = `${state.pending.id}/${choiceId}`;
  return log(
    {
      ...preview.camp,
      worldEvents: {
        ...state,
        pending: null,
        resolved: {
          ...state.resolved,
          [key]: Math.min(safe, (state.resolved[key] ?? 0) + 1),
        },
      },
    },
    `${preview.choice.name}. Spent ${Object.entries(preview.choice.cost)
      .map(([id, n]) => `${n} ${id}`)
      .join(', ')}; ${eventGainText(preview.actual)}.`,
  );
}
