import type { Song } from "@/models";
import { runOfflineDownloadJob } from "../lib/offlineDownloadJob";
import { cacheSongOffline } from "./cacheSongOffline";
import {
  advanceOfflineBatch,
  completeOfflineBatch,
  startOfflineBatch,
} from "./offlineDownloads";

/** How many songs cached and which ones failed, by title. */
export interface CacheSongsResult {
  cached: number;
  failed: string[];
}

/**
 * Cache several songs, reporting progress under `batchId`.
 *
 * The work runs as an "Offline Download" worker job so the main thread stays
 * free; the batch store is advanced from the job's progress events. When no
 * job service is registered (tests, a non-browser platform) the same loop
 * runs inline so the cache still fills.
 *
 * One song failing does not stop the batch: a source that cannot read a track
 * should not strand the rest, and the caller reports the failures. The batch
 * is always completed, so a card's ring never sticks at a partial count.
 *
 * @example
 * ```ts
 * const { cached, failed } = await cacheSongsOffline(songs, batchId);
 * ```
 *
 * @module
 */
export async function cacheSongsOffline(
  songs: Song[],
  batchId: string
): Promise<CacheSongsResult> {
  try {
    return await runOfflineDownloadJob(songs, batchId);
  } catch {
    return await cacheSongsInline(songs, batchId);
  }
}

/** The inline fallback: cache each song on the calling thread. */
async function cacheSongsInline(
  songs: Song[],
  batchId: string
): Promise<CacheSongsResult> {
  startOfflineBatch(
    batchId,
    songs.map((song) => song.id)
  );

  let cached = 0;
  const failed: string[] = [];

  try {
    for (const song of songs) {
      try {
        await cacheSongOffline(song);
        cached += 1;
      } catch {
        failed.push(song.title ?? song.filename);
      } finally {
        advanceOfflineBatch(batchId);
      }
    }
  } finally {
    completeOfflineBatch(batchId);
  }

  return { cached, failed };
}
