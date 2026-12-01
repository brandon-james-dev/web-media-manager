import { getStore } from "@/core/ports";
import { songToChild } from "@/core/contracts";
import type { Song } from "@/models";
import type { PlayQueue } from "./types";

function toQueue(entries: Song[]): PlayQueue {
  return { current: 0, position: 0, entries: entries.map(songToChild) };
}

/**
 * Domain: Play Queue.
 * Open Subsonic equivalent: getPlayQueue().
 *
 * Resolve a list of song ids into a `PlayQueue`, dropping ids the catalog no
 * longer holds. Transport-neutral: the caller supplies the ids and decides
 * where they came from, so a server can serve the same call from its own
 * persisted queue.
 *
 * @example
 * ```ts
 * const queue = await getPlayQueue(["01H...", "01H..."]);
 * queue.entries.length; // 2
 * ```
 */
export async function getPlayQueue(
  songIds: readonly string[]
): Promise<PlayQueue> {
  const store = getStore();
  const songs = await Promise.all(songIds.map((id) => store.get(id)));
  return toQueue(songs.filter((song): song is Song => !!song));
}
