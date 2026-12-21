import { it, expect } from 'vitest';
import { createHumanCamp } from './campaign';
import { discoveries } from '../content/settlement';
import {
  advanceCamp,
  tradePreview,
  sendCaravan,
  startManufacturing,
} from './settlement';

function session(interval: number, bulk: boolean) {
  let c = createHumanCamp();
  c.discoveries = Object.fromEntries(discoveries.map((d) => [d.id, true]));
  c.buildings = {
    'human.market': 1,
    'human.trading_post': 1,
    'human.freight_cart': 1,
    'human.stone_road': 2,
    'human.river_dock': 1,
    'human.storeyard': 4,
    'human.granary': 2,
    'human.farm': 1,
    'human.stone_camp': 2,
    'human.steelworks': 2,
    'human.shelter': 3,
  };
  c.housing = 12;
  c.resources.population = 12;
  c.workers = { ...c.workers, foraging: 0, farming: 2, stoneworking: 4 };
  c.resources.food = 500;
  c.resources.stone = 400;
  let sends = 0,
    shortages = 0,
    attention = 0;
  for (let t = 0; t < 1800; t++) {
    let sent = false;
    if (t % interval === 0) {
      for (const lane of ['caravan', 'barge'] as const) {
        const partner = lane === 'caravan' ? 'ridge' : 'forest';
        const p = tradePreview(c, lane === 'caravan' ? 1 : 2, partner, lane);
        if (!p.reason) {
          const order = tradePreview(
            c,
            lane === 'caravan' ? 1 : 2,
            partner,
            lane,
            3,
          );
          const prepaid = bulk && !order.reason && order.max * 3 > p.max;
          c = sendCaravan(
            c,
            prepaid ? order.max : p.max,
            partner,
            lane,
            prepaid ? 3 : 1,
          );
          sends++;
          sent = true;
        }
      }
    }
    if (sent) attention++;
    if (!c.manufacturing) c = startManufacturing(c, 'steel', 5, false);
    c = advanceCamp(c, 1000);
    if (c.resources.food === 0) shortages++;
  }
  return {
    bulk,
    interval,
    sends,
    attention,
    shortages,
    steel: c.resources.steel,
    iron: c.resources.iron,
    charcoal: c.resources.charcoal,
    loads: c.deliveries,
  };
}
// Isolate dispatch frequency from manufacturing clicks. Both runs attempt the
// same paid Steel order every idle second in a stocked late-game fixture.
it('cuts dispatches without sacrificing active production over 30 minutes', () => {
  const single = session(1, false),
    group = session(1, true);
  expect(group.sends).toBeLessThan(single.sends / 2);
  expect(group.attention).toBeLessThan(single.attention / 2);
  expect(group.steel).toBeGreaterThan(0);
  expect(group.steel).toEqual(single.steel);
  expect(group.loads).toEqual(single.loads);
  expect(group.shortages).toBe(0);
});
it.each([60, 120])(
  'improves output checking trade every %i seconds without requiring more dispatches',
  (interval) => {
    const single = session(interval, false),
      group = session(interval, true);
    expect(group.sends).toBeLessThanOrEqual(single.sends);
    expect(group.steel!).toBeGreaterThan(2 * single.steel!);
    expect(group.shortages).toBe(0);
  },
);
