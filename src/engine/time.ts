/**
 * Elapsed wall-clock time for a simulation/save boundary.
 * Clock rollback produces no progress; invalid timestamps are rejected.
 * Offline caps and simulation stepping belong to the consuming system.
 */
export function elapsedMilliseconds(previous: number, current: number): number {
  if (
    !Number.isSafeInteger(previous) ||
    !Number.isSafeInteger(current) ||
    previous < 0 ||
    current < 0
  ) {
    throw new RangeError(
      'Timestamps must be non-negative safe integer milliseconds.',
    );
  }
  return Math.max(0, current - previous);
}
