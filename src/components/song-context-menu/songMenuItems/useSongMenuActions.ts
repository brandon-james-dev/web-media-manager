import { useCallback, useMemo } from "react";
import { wmmBus } from "@/events";
import { useFavorites, useHiddenSongs, usePlayback } from "@/hooks";
import { useOfflineSongs } from "@/modules/offline";
import {
  albumOfflineBatchId,
  cacheSongsOffline,
  removeSongOffline,
} from "@/modules/offline";
import { hideTracks, unhideTracks } from "@/core/ui";
import type { Song } from "@/models";
import type { SyncDevice } from "@/modules/sync/models";
import { useTranslation } from "@/i18n";
import type { SongMenuNotify } from "./types";

/**
 * The actions a song menu performs, and the state that decides how they read.
 *
 * Kept apart from the group layout so an action's behavior (cache, hide,
 * favorite, remove from device) is found without scrolling past the menu
 * structure.
 *
 * @example
 * ```ts
 * const { toggleOffline, isQueued } = useSongMenuActions({ ... });
 * ```
 */
export function useSongMenuActions({
  target,
  song,
  devices,
  queuedSongs,
  removeTracksFromDevice,
  notify,
  selectionLabel,
  trackLabel,
}: {
  target: Song[];
  song: Song | undefined;
  devices: SyncDevice[];
  queuedSongs: Song[];
  removeTracksFromDevice: (
    device: SyncDevice,
    trackIds: number[]
  ) => Promise<void>;
  notify: SongMenuNotify;
  selectionLabel: string;
  trackLabel: string;
}) {
  const { t } = useTranslation();
  const { nowPlaying, isPlaying } = usePlayback();
  const { isFavorite, toggleFavorite } = useFavorites();
  const { offlineSongIds } = useOfflineSongs();
  const { hiddenSongIds } = useHiddenSongs();

  const isQueued = useMemo(() => {
    const queuedIds = new Set(queuedSongs.map((x) => x.id));

    return target.every((s) => queuedIds.has(s.id));
  }, [queuedSongs, target]);

  const isNowPlaying = useMemo(
    () => Boolean(song && nowPlaying?.id === song.id && isPlaying),
    [song, nowPlaying, isPlaying]
  );

  const onItemClick = useCallback(
    (callback: () => void) => {
      wmmBus.publish("wmm.ui.selectionChanged", {
        songIds: target.map((x) => x.id),
      });
      callback();
    },
    [target]
  );

  /**
   * Device tracks are read from the device on demand and never imported into
   * the library, so the store's hidden filter never sees them — hiding one
   * would write a row that changes nothing. The action is withheld instead.
   */
  const isDeviceTrack = useMemo(() => {
    if (target.length === 0) return false;
    const deviceIds = new Set(devices.map((device) => device.id));
    return target.every((s) => deviceIds.has(s.sourceId));
  }, [devices, target]);

  /**
   * The device tracks behind the selection, grouped by device.
   *
   * A device track is identified on the device by its numeric `SyncTrack.id`,
   * which the song row does not carry: the row keeps the device path in
   * `relativePath`, so the track is resolved by matching that path. A song
   * whose device is unplugged, or whose path no longer exists, is skipped
   * rather than failing the whole removal.
   */
  const deviceRemoval = useMemo(() => {
    const byDevice = new Map<
      string,
      { device: SyncDevice; trackIds: number[] }
    >();

    for (const s of target) {
      const device = devices.find((candidate) => candidate.id === s.sourceId);
      if (!device?.connected) continue;

      const track = (device.media?.tracks ?? []).find(
        (candidate) => candidate.path === s.relativePath
      );
      if (!track) continue;

      const entry = byDevice.get(device.id) ?? { device, trackIds: [] };
      entry.trackIds.push(track.id);
      byDevice.set(device.id, entry);
    }

    return byDevice;
  }, [devices, target]);

  /** Delete the selection from the device it lives on. */
  const removeFromDevice = useCallback(async () => {
    for (const { device, trackIds } of deviceRemoval.values()) {
      await removeTracksFromDevice(device, trackIds);
    }
  }, [deviceRemoval, removeTracksFromDevice]);

  /** Favorite every selected song, or unfavorite them when all already are. */
  const toggleFavorites = useCallback(async () => {
    const allFavorite = target.every((s) => isFavorite(s.id));
    for (const s of target) {
      if (isFavorite(s.id) === allFavorite) await toggleFavorite(s.id);
    }
  }, [target, isFavorite, toggleFavorite]);

  /**
   * Cache the selection for offline use, or drop it when every song is
   * already cached. Cached audio is what a sync job can read from a remote
   * source, and what lets a song play without the network.
   */
  const toggleOffline = useCallback(async () => {
    const allCached = target.every((s) => offlineSongIds.has(s.id));

    if (allCached) {
      for (const s of target) await removeSongOffline(s.id);
      notify("success", t("library.removedDownload"), selectionLabel);
      return;
    }

    let cached = 0;
    const failed: string[] = [];

    /**
     * Cache the selection as one worker batch. A selection drawn from a single
     * album reports under that album's id, so its card fills in; a mixed
     * selection gets its own batch id and leaves the album cards alone.
     */
    const albums = new Set(target.map((s) => `${s.album}\u0000${s.artist}`));
    const batchId =
      albums.size === 1
        ? albumOfflineBatchId({
            title: target[0]?.album ?? "",
            artist: target[0]?.artist ?? "",
          })
        : `selection:${target.map((s) => s.id).join(",")}`;

    const result = await cacheSongsOffline(target, batchId);
    cached = result.cached;
    failed.push(...result.failed);

    if (cached > 0) {
      notify(
        "success",
        t("library.availableOffline"),
        t("library.songsCached", [cached])
      );
    }

    if (failed.length > 0) {
      notify(
        "error",
        t("library.cacheFailedCount", [failed.length]),
        failed.slice(0, 3).join(", ")
      );
    }
  }, [target, offlineSongIds, notify, selectionLabel, t]);

  /**
   * Hide the selection from the library, or bring it back when every song is
   * already hidden. Hidden songs are filtered out of every browse list, so the
   * page selection is cleared: the rows are about to disappear.
   */
  const toggleHidden = useCallback(async () => {
    const allHidden = target.every((s) => hiddenSongIds.has(s.id));

    if (allHidden) {
      await unhideTracks(target.map((s) => s.id));
      notify(
        "success",
        t("library.tracksUnhidden", [target.length]),
        trackLabel
      );
      return;
    }

    await hideTracks(
      target.map((s) => ({ songId: s.id, sourceId: s.sourceId }))
    );
    wmmBus.publish("wmm.ui.selectionChanged", { songIds: [] });
    notify("success", t("library.tracksHidden", [target.length]), trackLabel);
  }, [target, hiddenSongIds, notify, trackLabel, t]);

  return {
    isQueued,
    isNowPlaying,
    onItemClick,
    isDeviceTrack,
    deviceRemoval,
    removeFromDevice,
    toggleFavorites,
    toggleOffline,
    toggleHidden,
    isFavorite,
    offlineSongIds,
    hiddenSongIds,
  };
}
