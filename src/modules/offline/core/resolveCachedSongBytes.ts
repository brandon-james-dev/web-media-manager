import type { SongBytesResolver } from "@/core/ports";
import { resolveSongBytesWithCache } from "./resolveSongBytesWithCache";
import { resolveThroughSource } from "./resolveThroughSource";

/**
 * Resolve a song's bytes, preferring the offline cache.
 *
 * A sync job runs in a worker, where a remote source's credentials
 * (localStorage-backed) are unreachable — so a Subsonic song that is not
 * cached cannot be read there at all. The cache is checked first for every
 * source, which also keeps a local song readable if its folder is gone.
 *
 * @example
 * ```ts
 * const bytes = await resolveCachedSongBytes(song);
 * ```
 */
export const resolveCachedSongBytes: SongBytesResolver = async (song) =>
  await resolveSongBytesWithCache(song, resolveThroughSource);
