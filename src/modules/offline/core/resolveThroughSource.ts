import { getSourcesStore, getSourceStrategy } from "@/core/ports";
import type { SongBytesResolver } from "./resolveSongBytesWithCache";

/**
 * Resolve a song's bytes through its own source strategy — the same dispatch
 * playback uses. Kept here so the sync writer and the cache share one path.
 *
 * @example
 * ```ts
 * const bytes = await resolveThroughSource(song);
 * ```
 *
 * @module
 */
export const resolveThroughSource: SongBytesResolver = async (song) => {
  const sources = await getSourcesStore().getSources();
  const source = sources.find((s) => s.id === song.sourceId);
  if (!source) return null;

  const resolve = getSourceStrategy(source.kind);

  return resolve ? resolve(song) : null;
};
