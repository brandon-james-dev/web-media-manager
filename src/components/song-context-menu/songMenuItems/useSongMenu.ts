import { useCallback, useMemo, type ComponentPropsWithoutRef } from "react";
import { useLocation, useParams } from "react-router";
import { useSourceKinds } from "@/hooks";
import { useSync } from "@/modules/sync";
import { toast } from "@/components/ui/toast";
import { useTranslation } from "@/i18n";
import type { Song } from "@/models";
import { buildSongMenuGroups } from "./buildSongMenuGroups";
import { useSongMenuActions } from "./useSongMenuActions";
import { useSongMenuPlaylists } from "./useSongMenuPlaylists";
import { useSongMenuTarget } from "./useSongMenuTarget";
import type { SongMenu } from "./types";

/**
 * The song actions, defined once for every surface that offers them.
 *
 * The desktop context menu and the mobile drawer render the same groups, so
 * an action added here appears in both without touching either surface. A
 * `playlistId` adds the "remove from playlist" action for that playlist,
 * disabled while its source keeps it read-only.
 *
 * The work is split by concern: `useSongMenuTarget` resolves which songs the
 * menu acts on, `useSongMenuPlaylists` owns the playlist list and its writes,
 * `useSongMenuActions` owns the per-action behavior, and
 * `buildSongMenuGroups` lays the groups out.
 *
 * @example
 * ```tsx
 * const menu = useSongMenu(songs, playlistId);
 * menu.groups.map((group) => group.id);
 * ```
 */
export function useSongMenu(songs: Song[], playlistId?: string): SongMenu {
  const { mode } = useParams();
  const { pathname } = useLocation();
  const { queuedSongs, devices, removeTracksFromDevice } = useSync();
  const sourceKinds = useSourceKinds();
  const { t } = useTranslation();

  const { song, target, targetEditable, sources, onOpen } =
    useSongMenuTarget(songs);

  /** Report an action's outcome, from either the menu or the drawer. */
  const notify = useCallback(
    (
      type: "success" | "error" | "info",
      title: string,
      description?: string,
      actionProps?: ComponentPropsWithoutRef<"button">
    ) => {
      toast.add({ type, title, description, actionProps });
    },
    []
  );

  /** "Seed Track 1" for one song, "3 songs" for a selection. */
  const selectionLabel =
    target.length === 1
      ? (song?.title ?? t("library.songCount", [1]))
      : t("library.songCount", [target.length]);

  /** "Artist - Title" for one song, "3 songs" for a selection. */
  const trackLabel =
    target.length === 1
      ? t("library.trackLabel", [
          song?.albumArtist || song?.artist || "",
          song?.title ?? "",
        ])
      : t("library.songCount", [target.length]);

  const {
    editablePlaylists,
    playlistReadOnly,
    newPlaylistOpen,
    setNewPlaylistOpen,
    addToPlaylist,
    createPlaylist,
  } = useSongMenuPlaylists({
    playlistId,
    sources,
    target,
    notify,
    selectionLabel,
  });

  const {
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
  } = useSongMenuActions({
    target,
    song,
    devices,
    queuedSongs,
    removeTracksFromDevice,
    notify,
    selectionLabel,
    trackLabel,
  });

  const isInSyncPage = useMemo(() => pathname.includes("sync"), [pathname]);
  const isPlaybackHidden =
    (mode !== undefined && mode !== "playback") || isInSyncPage;
  const isEditHidden = mode !== "edit" || isInSyncPage;
  const hasConnectedDevices = devices.length > 0;

  const groups = useMemo(
    () =>
      buildSongMenuGroups({
        t,
        target,
        song,
        isNowPlaying,
        isPlaybackHidden,
        isEditHidden,
        isDeviceTrack,
        isQueued,
        hasConnectedDevices,
        targetEditable,
        playlistId,
        playlistReadOnly,
        editablePlaylists,
        sourceKinds,
        isFavorite,
        offlineSongIds,
        hiddenSongIds,
        deviceRemoval,
        selectionLabel,
        onItemClick,
        notify,
        setNewPlaylistOpen,
        addToPlaylist,
        toggleFavorites,
        toggleOffline,
        toggleHidden,
        removeFromDevice,
      }),
    [
      t,
      target,
      song,
      isNowPlaying,
      isPlaybackHidden,
      isEditHidden,
      isDeviceTrack,
      isQueued,
      hasConnectedDevices,
      targetEditable,
      playlistId,
      playlistReadOnly,
      editablePlaylists,
      sourceKinds,
      isFavorite,
      offlineSongIds,
      hiddenSongIds,
      deviceRemoval,
      selectionLabel,
      onItemClick,
      notify,
      setNewPlaylistOpen,
      addToPlaylist,
      toggleFavorites,
      toggleOffline,
      toggleHidden,
      removeFromDevice,
    ]
  );

  return {
    groups,
    target,
    newPlaylistOpen,
    setNewPlaylistOpen,
    createPlaylist,
    onOpen,
  };
}
