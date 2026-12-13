import { describe, expect, it } from 'vitest';
import { elapsedMilliseconds } from './time';

describe('elapsed time at the save boundary', () => {
  it('preserves a long absence without inventing an offline cap', () => {
    const start = 1_000_000;
    const week = 7 * 24 * 60 * 60 * 1000;
    expect(elapsedMilliseconds(start, start + week)).toBe(week);
  });

  it('grants no progress for equal timestamps or a clock rollback', () => {
    expect(elapsedMilliseconds(1000, 1000)).toBe(0);
    expect(elapsedMilliseconds(1000, 900)).toBe(0);
  });

  it.each([NaN, Infinity, -1, 0.5, Number.MAX_SAFE_INTEGER + 1])(
    'rejects invalid timestamp %s at either boundary',
    (invalid) => {
      expect(() => elapsedMilliseconds(invalid, 1000)).toThrow(RangeError);
      expect(() => elapsedMilliseconds(1000, invalid)).toThrow(RangeError);
    },
  );
});
