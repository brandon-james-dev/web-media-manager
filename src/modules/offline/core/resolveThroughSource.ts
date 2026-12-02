/**
 * Resolves a song's bytes from its music source, bypassing the cache.
 *
 * @example
 * ```ts
 * const bytes = await resolveThroughSource(songId, resolver);
 * ```
 *
 * @module
 */
export { resolveThroughSource } from "../lib/songOffline";
