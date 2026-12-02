/**
 * Resolves a song's bytes, preferring the offline cache over the source.
 *
 * @example
 * ```ts
 * const bytes = await resolveSongBytesWithCache(songId, resolver);
 * ```
 *
 * @module
 */
export { resolveSongBytesWithCache } from "../lib/songOffline";
export type { SongBytesResolver } from "../lib/songOffline";
