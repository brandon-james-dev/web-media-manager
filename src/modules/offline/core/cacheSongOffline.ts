import type { Song } from "@/models";
import { putOfflineAudio } from "../lib/offlineAudioStore";
import { resolveThroughSource } from "./resolveThroughSource";

/**
 * Cache one song's audio for offline use. Returns the cached byte length.
 *
 * @example
 * ```ts
 * const size = await cacheSongOffline(song);
 * ```
 *
 * @module
 */
export async function cacheSongOffline(song: Song): Promise<number> {
  const bytes = await resolveThroughSource(song);

  if (!bytes) {
    throw new Error(
      `Could not read "${song.title}" from its source, so it was not cached.`
    );
  }

  const record = await putOfflineAudio({
    songId: song.id,
    sourceId: song.sourceId,
    bytes,
  });

  return record.size;
}
