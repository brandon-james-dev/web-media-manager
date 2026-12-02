import type { Song } from "@/models";
import { getOfflineAudioBytes } from "../lib/offlineAudioStore";

/** Reads a song's audio from wherever it lives (source stream, file handle). */
export type SongBytesResolver = (song: Song) => Promise<ArrayBuffer | null>;

/**
 * Resolve a song's audio, preferring the offline cache.
 *
 * The cache comes first for two reasons: a cached song plays without the
 * network, and a sync job runs in a worker where a remote source's
 * credentials are unreachable — so a cached song is the only kind a worker
 * can read from a remote source at all.
 *
 * @example
 * ```ts
 * const bytes = await resolveSongBytesWithCache(song, resolveThroughSource);
 * ```
 *
 * @module
 */
export async function resolveSongBytesWithCache(
  song: Song,
  resolveFromSource: SongBytesResolver,
  readCache: (songId: string) => Promise<ArrayBuffer | null> = getOfflineAudioBytes
): Promise<ArrayBuffer | null> {
  const cached = await readCache(song.id);
  if (cached) return cached;

  return await resolveFromSource(song);
}
