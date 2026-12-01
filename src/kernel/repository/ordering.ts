/**
 * Ordering helpers shared by every store implementation.
 *
 * Structural over the fields it reads, so the kernel orders a `Song` without
 * depending on the model.
 *
 * @example
 * ```ts
 * songs.sort(compareDiscThenTrack);
 * ```
 *
 * @module
 */

/** The fields {@link compareDiscThenTrack} reads. */
export interface DiscTrackOrderable {
  discNumber?: number;
  track?: number;
}

/** Orders two numbers, with a missing one last. */
function compareNumbersLast(
  left: number | undefined,
  right: number | undefined
): number {
  if (left === right) return 0;
  if (left === undefined) return 1;
  if (right === undefined) return -1;
  return left - right;
}

/**
 * Orders two items by disc, then track, with a missing number last, so one
 * album's songs stay in the order the album lists them.
 *
 * @example
 * ```ts
 * songs.sort(compareDiscThenTrack);
 * ```
 */
export function compareDiscThenTrack(
  a: DiscTrackOrderable,
  b: DiscTrackOrderable
): number {
  const byDisc = compareNumbersLast(a.discNumber, b.discNumber);
  if (byDisc !== 0) return byDisc;
  return compareNumbersLast(a.track, b.track);
}
