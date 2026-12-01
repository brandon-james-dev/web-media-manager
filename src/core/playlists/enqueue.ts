import { getPlaylistEventSink } from "@/core/ports";
import type { Song } from "@/models";

/**
 * Domain: Play Queue.
 * Low-level: announce that a song was enqueued. The payload carries the id
 * only — the provider and store resolve it to a `Song`. Publishing goes
 * through the playlist event sink port, so core never imports the client
 * event bus.
 *
 * @example
 * ```ts
 * enqueue(song);
 * ```
 */
export function enqueue(song: Song): void {
  getPlaylistEventSink()?.songEnqueued({ songId: song.id });
}
