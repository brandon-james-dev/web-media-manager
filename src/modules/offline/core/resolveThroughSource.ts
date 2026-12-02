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
  const { getSourcesStore } = await import("@/core/ports");
  const sources = await getSourcesStore().getSources();
  const source = sources.find((s) => s.id === song.sourceId);
  if (!source) return null;

  // Imported lazily: the source strategies pull in the Subsonic client, which
  // a worker should not load until a job actually needs it.
  const { allMusicSourceStrategies } = await import("@/lib/sources");
  const strategy = allMusicSourceStrategies.find((s) => s.kind === source.kind);

  return strategy ? strategy.resolveSongBytes(song) : null;
};
