/**
 * Caches a set of songs' audio for offline playback, reporting progress per song.
 *
 * @example
 * ```ts
 * const result = await cacheSongsOffline(songIds);
 * ```
 *
 * @module
 */
export { cacheSongsOffline } from "../lib/songOffline";
export type { CacheSongsResult } from "../lib/songOffline";
