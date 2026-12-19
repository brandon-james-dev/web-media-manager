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
export function compareNumbersLast(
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

/**
 * One collator for every text comparison. `String.prototype.localeCompare`
 * builds a collator per call, which a sort of a whole library pays for on
 * every pair.
 */
const collator = new Intl.Collator(undefined, { sensitivity: "base" });

/**
 * Orders two sort values. Numbers compare numerically with a missing value
 * last, so track 2 precedes track 10; everything else compares through the
 * shared collator.
 *
 * @example
 * ```ts
 * songs.sort((a, b) => compareValues(a.track, b.track));
 * ```
 */
export function compareValues(left: unknown, right: unknown): number {
  if (typeof left === "number" || typeof right === "number") {
    return compareNumbersLast(
      typeof left === "number" ? left : undefined,
      typeof right === "number" ? right : undefined
    );
  }

  return collator.compare(String(left ?? ""), String(right ?? ""));
}
