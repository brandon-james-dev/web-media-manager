/**
 * Playlist event sink port: how the core playlist functions announce a change
 * without depending on the client event bus.
 *
 * The browser binding forwards each call to `WmmBus`; a server binding can
 * forward to SSE, a websocket, or nothing at all. Core stays free of RxJS and
 * of `@/events`, which is what lets the same playlist functions run on a
 * server.
 *
 * @example
 * ```ts
 * setPlaylistEventSink({
 *   playlistCreated: ({ playlistId }) => bus.publish("wmm.playlists.created", { playlistId }),
 * });
 * ```
 */
export interface PlaylistEventSink {
  /** A playlist was created. */
  playlistCreated(event: { playlistId: string }): void;
  /** A playlist's metadata or contents were saved. */
  playlistUpdated(event: { playlistId: string }): void;
  /** Songs were appended to a playlist. */
  songsAdded(event: { playlistId: string; songIds: string[] }): void;
  /** A song moved to a new index within a playlist. */
  songMoved(event: { playlistId: string; songId: string; toIndex: number }): void;
  /** A song was removed from a playlist. */
  songRemoved(event: { playlistId: string; songId: string }): void;
  /** A playlist was deleted. */
  playlistDeleted(event: { playlistId: string }): void;
  /** The play queue changed. */
  queueChanged(event: { songIds: string[] }): void;
  /** A song was enqueued. */
  songEnqueued(event: { songId: string }): void;
}

let playlistEventSink: PlaylistEventSink | null = null;

/** Register the platform's playlist event sink during bootstrap. */
export function setPlaylistEventSink(sink: PlaylistEventSink | undefined): void {
  playlistEventSink = sink ?? null;
}

/**
 * Access the playlist event sink. Absent when a host registered none, which is
 * a valid configuration: the mutation still happens, only the announcement is
 * skipped.
 */
export function getPlaylistEventSink(): PlaylistEventSink | undefined {
  return playlistEventSink ?? undefined;
}
