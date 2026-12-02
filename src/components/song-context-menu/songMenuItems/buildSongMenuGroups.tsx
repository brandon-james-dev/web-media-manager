import {
  Download,
  Eye,
  EyeOff,
  HardDriveDownload,
  Heart,
  ListMusic,
  ListPlus,
  MinusCircle,
  Pause,
  Pen,
  PencilRuler,
  Play,
  PlusCircle,
  Trash2,
} from "lucide-react";
import { wmmBus } from "@/events";
import { isAlwaysOfflineKind } from "@/core/offline";
import { removeSongsFromPlaylist } from "@/core/playlists";
import type { MusicSourceKind } from "@/core/contracts";
import type { Playlist, Song } from "@/models";
import { isModuleEnabled } from "@/modules";
import type { UseTranslationResult } from "@/i18n";
import type { SongMenuGroup, SongMenuNotify } from "./types";

/**
 * Everything the group layout reads. Assembled by `useSongMenu` from the
 * target, playlist and action hooks, so this module stays a pure function of
 * its inputs and can be reasoned about without React.
 */
export interface SongMenuGroupParams {
  t: UseTranslationResult["t"];
  target: Song[];
  song: Song | undefined;
  isNowPlaying: boolean;
  isPlaybackHidden: boolean;
  isEditHidden: boolean;
  isDeviceTrack: boolean;
  isQueued: boolean;
  hasConnectedDevices: boolean;
  targetEditable: boolean;
  playlistId: string | undefined;
  playlistReadOnly: boolean;
  editablePlaylists: Playlist[];
  sourceKinds: ReadonlyMap<string, MusicSourceKind>;
  isFavorite: (songId: string) => boolean;
  offlineSongIds: ReadonlySet<string>;
  hiddenSongIds: ReadonlySet<string>;
  deviceRemoval: ReadonlyMap<string, { trackIds: number[] }>;
  selectionLabel: string;
  onItemClick: (callback: () => void) => void;
  notify: SongMenuNotify;
  setNewPlaylistOpen: (open: boolean) => void;
  addToPlaylist: (playlistId: string) => Promise<void>;
  toggleFavorites: () => Promise<void>;
  toggleOffline: () => Promise<void>;
  toggleHidden: () => Promise<void>;
  removeFromDevice: () => Promise<void>;
}

/**
 * The song actions, laid out once for every surface that offers them.
 *
 * The desktop context menu and the mobile drawer render the same groups, so an
 * action added here appears in both without touching either surface.
 *
 * @example
 * ```ts
 * const groups = buildSongMenuGroups({ ... });
 * groups.find((group) => group.id === "playback")?.actions;
 * ```
 */
export function buildSongMenuGroups({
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
}: SongMenuGroupParams): SongMenuGroup[] {
  const allFavorite = target.every((s) => isFavorite(s.id));
  const allOffline = target.every((s) => offlineSongIds.has(s.id));
  const allHidden = target.every((s) => hiddenSongIds.has(s.id));

  return [
    {
      id: "playback",
      label: t("playback.section"),
      hidden: isPlaybackHidden,
      actions: [
        {
          id: "play",
          label: isNowPlaying
            ? t("playback.pause")
            : target.length === 1
              ? t("playback.playSong")
              : t("playback.playAll"),
          icon: isNowPlaying ? (
            <Pause className="fill-foreground" />
          ) : (
            <Play className="fill-foreground" />
          ),
          onSelect: () =>
            onItemClick(() =>
              isNowPlaying
                ? wmmBus.invoke("wmm.playback.playpause")
                : song &&
                wmmBus.invoke("wmm.playback.playSong", {
                  songId: song.id,
                })
            ),
        },
        {
          id: "queue",
          label: t("playback.addToQueue"),
          icon: <PlusCircle />,
          onSelect: () =>
            onItemClick(() =>
              wmmBus.invoke("wmm.playback.addToQueue", {
                songIds: target.map((s) => s.id),
              })
            ),
        },
      ],
    },
    {
      id: "playlist",
      label: t("playlist.section"),
      hidden: isPlaybackHidden,
      actions: [
        {
          id: "favorites",
          label: allFavorite
            ? t("library.unfavoriteSelection")
            : t("library.favoriteSelection"),
          icon: <Heart />,
          onSelect: () => void toggleFavorites(),
        },
        {
          id: "remove-from-playlist",
          label: t("playlist.removeTrack"),
          icon: <MinusCircle />,
          hidden: playlistId === undefined,
          disabled: playlistReadOnly,
          onSelect: () => {
            if (playlistId === undefined) return;
            void removeSongsFromPlaylist(
              playlistId,
              target.map((s) => s.id)
            );
          },
        },
      ],
      submenu: {
        id: "add-to-playlist",
        label: t("playlist.addSelection"),
        icon: <ListPlus />,
        actions: [
          ...editablePlaylists.map((playlist) => ({
            id: `playlist:${playlist.id}`,
            label: playlist.name,
            icon: <ListMusic />,
            trailing: (
              <span className="text-xs text-muted-foreground tabular-nums">
                {playlist.songs.length}
              </span>
            ),
            onSelect: () => {
              void addToPlaylist(playlist.id)
                .then(() =>
                  notify(
                    "success",
                    t("playlist.addedTo", [playlist.name]),
                    selectionLabel
                  )
                )
                .catch(() =>
                  notify("error", t("playlist.addFailed", [playlist.name]))
                );
            },
          })),
          {
            id: "new-playlist",
            label: t("playlist.create"),
            icon: <PlusCircle />,
            onSelect: () => setNewPlaylistOpen(true),
          },
        ],
      },
    },
    {
      id: "editing",
      label: t("library.editing"),
      hidden: isEditHidden,
      actions: [
        {
          id: "quick-edit",
          label: t("library.quickEdit"),
          icon: <Pen />,
          onSelect: () =>
            onItemClick(() =>
              wmmBus.invoke("wmm.library.song.quickEdit", {
                songIds: target.map((s) => s.id),
              })
            ),
        },
        {
          id: "advanced-edit",
          label: t("library.advancedEdit"),
          icon: <PencilRuler />,
          disabled: !targetEditable,
          onSelect: () =>
            song && wmmBus.invoke("wmm.library.song.edit", { songId: song.id }),
        },
      ],
    },
    {
      id: "offline",
      label: t("library.offline"),
      /**
       * A local folder and a sync device already hold their own audio, so
       * there is nothing to download and nothing to remove.
       */
      hidden:
        !isModuleEnabled("offline") ||
        target.every((s) => isAlwaysOfflineKind(sourceKinds.get(s.sourceId))),
      actions: [
        {
          id: "cache-offline",
          label: allOffline
            ? t("library.removeDownload")
            : t("library.makeAvailableOffline"),
          icon: allOffline ? <HardDriveDownload /> : <Download />,
          onSelect: () => void toggleOffline(),
        },
      ],
    },
    {
      id: "sync",
      label: t("sync.title"),
      /**
       * Shown whenever a device is connected: queueing is the common case,
       * and removing only appears once the songs are actually queued.
       */
      hidden: !hasConnectedDevices,
      actions: [
        {
          id: "queue-sync",
          label: t("sync.addToQueue"),
          icon: <PlusCircle />,
          /**
           * Only downloaded audio can be written to a device, so the action
           * stays visible but disabled for songs that are not cached.
           */
          hidden: isQueued,
          disabled: !allOffline,
          onSelect: () =>
            onItemClick(() =>
              wmmBus.invoke("wmm.sync.queueSongs", {
                songIds: target.map((s) => s.id),
              })
            ),
        },
        {
          id: "dequeue",
          label: t("sync.removeFromQueue"),
          icon: <MinusCircle />,
          hidden: !isQueued,
          onSelect: () =>
            onItemClick(() =>
              wmmBus.invoke("wmm.sync.dequeueSongs", {
                songIds: target.map((s) => s.id),
              })
            ),
        },
      ],
    },
    {
      id: "hidden",
      label: t("library.visibility"),
      hidden: isDeviceTrack,
      actions: [
        {
          id: "hide-tracks",
          label: allHidden
            ? t("library.unhideSelection", [target.length])
            : t("library.hideSelection", [target.length]),
          icon: allHidden ? <Eye /> : <EyeOff />,
          onSelect: () => void toggleHidden(),
        },
      ],
    },
    {
      id: "device",
      label: t("sync.title"),
      hidden: !isDeviceTrack,
      actions: [
        {
          id: "remove-from-device",
          label:
            target.length === 1
              ? t("sync.removeFromDevice")
              : t("sync.removeSelectedFromDevice", [target.length]),
          icon: <Trash2 />,
          disabled: deviceRemoval.size === 0,
          onSelect: () => void removeFromDevice(),
        },
      ],
    },
  ].map((group) => ({
    // A device track is read from the device, never imported into the
    // library, so the library actions do not apply to it: favoriting,
    // playlists, editing, offline caching, queueing and hiding all write
    // rows the device would never see. Only the device group survives, so
    // the menu offers the one action that does something.
    ...group,
    hidden: isDeviceTrack ? group.id !== "device" : group.hidden,
  }));
}
