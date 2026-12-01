import { getPlaylistEventSink } from "@/core/ports";
import type { Song } from "@/models";

/**
 * Domain: Play Queue.
 * Open Subsonic equivalent: savePlayQueue().
 *
 * Announce a new queue. The payload carries ids only — the provider and store
 * resolve them to `Song` objects. Publishing goes through the playlist event
 * sink port, so core never imports the client event bus.
 *
 * @example
 * ```ts
 * savePlayQueue(nowPlaying);
 * ```
 */
export function savePlayQueue(entries: Song[]): void {
  getPlaylistEventSink()?.queueChanged({
    songIds: entries.map((song) => song.id),
  });
}
