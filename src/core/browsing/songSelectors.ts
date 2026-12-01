import type { Song } from "@/models";
import { compareDiscThenTrack } from "@/kernel";
import { isSongOffline } from "@/core/offline";

/**
 * The sortable columns a song list offers, each mapping to the value it sorts
 * by. A column is sortable exactly when it appears here, so the table and the
 * store agree on what a sort means.
 *
 * @example
 * ```ts
 * songs.sort((a, b) => selectors.title(a).localeCompare(selectors.title(b)));
 * ```
 */
export const selectors = {
  title: (s: Song) => s.title,
  artist: (s: Song) => s.artist,
  album: (s: Song) => s.album,
  track: (s: Song) => s.track,
  genre: (s: Song) => s.genre,
  year: (s: Song) => s.year,
  duration: (s: Song) => s.duration,
  bitrate: (s: Song) => s.bitrate,
  /**
   * Offline sorts below online: a cached song yields `false`, an uncached one
   * `true`, so ascending order lists the songs that are already available
   * offline first.
   */
  offline: (s: Song) => !isSongOffline(s.id),
} as const;

export type SortableColumn = keyof typeof selectors;

/**
 * The tie-breaker a sort applies when its primary comparison is equal: disc
 * then track for an album sort, and none for any other column.
 *
 * @example
 * ```ts
 * sortTieBreaker(selectors.album); // compareDiscThenTrack
 * sortTieBreaker(selectors.title); // undefined
 * ```
 */
export function sortTieBreaker(
  selector: unknown
): ((a: Song, b: Song) => number) | undefined {
  return selector === selectors.album ? compareDiscThenTrack : undefined;
}

export { compareDiscThenTrack };
