import { deleteOfflineAudio } from "../lib/offlineAudioStore";

/**
 * Drop a song's cached audio. No-op when it was not cached.
 *
 * @example
 * ```ts
 * await removeSongOffline(songId);
 * ```
 *
 * @module
 */
export async function removeSongOffline(songId: string): Promise<void> {
  await deleteOfflineAudio(songId);
}
