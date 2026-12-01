import { wmmBus } from "@/events";
import type { PlaylistEventSink } from "@/core/ports";

/**
 * Browser playlist event sink: forwards every core playlist announcement to
 * `WmmBus`, which is where the app's providers and views listen.
 *
 * Core publishes through the sink port instead of importing the bus, so the
 * same playlist functions run on a server that has no RxJS.
 *
 * @example
 * ```ts
 * setPlaylistEventSink(createBusPlaylistEventSink());
 * ```
 */
export function createBusPlaylistEventSink(): PlaylistEventSink {
  return {
    playlistCreated: ({ playlistId }) =>
      wmmBus.publish("wmm.playlists.created", { playlistId }),
    playlistUpdated: ({ playlistId }) =>
      wmmBus.publish("wmm.playlists.updated", { playlistId }),
    songsAdded: ({ playlistId, songIds }) =>
      wmmBus.publish("wmm.playlists.songsAdded", { playlistId, songIds }),
    songMoved: ({ playlistId, songId, toIndex }) =>
      wmmBus.publish("wmm.playlists.songMoved", {
        playlistId,
        songId,
        toIndex,
      }),
    songRemoved: ({ playlistId, songId }) =>
      wmmBus.publish("wmm.playlists.songRemoved", { playlistId, songId }),
    playlistDeleted: ({ playlistId }) =>
      wmmBus.publish("wmm.playlists.deleted", { playlistId }),
    queueChanged: ({ songIds }) =>
      wmmBus.publish("wmm.playback.queueChanged", { songIds }),
    songEnqueued: ({ songId }) =>
      wmmBus.publish("wmm.playlists.songAdded", { songId }),
  };
}
