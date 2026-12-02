import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { getPlaylistStore } from "@/core/ports";
import {
  addSongsToPlaylist,
  isPlaylistReadOnly,
  savePlaylist,
} from "@/core/playlists";
import type { MusicSource, Playlist, Song } from "@/models";
import { FAVORITES_PLAYLIST_ID } from "@/models";
import { useTranslation } from "@/i18n";
import type { SongMenuNotify } from "./types";

/**
 * The playlist list behind the "Add to playlist" submenu, plus the actions
 * that write to it.
 *
 * The list stays live while the surface is mounted, so a playlist created
 * elsewhere shows up without a reload.
 *
 * @example
 * ```ts
 * const { editablePlaylists, addToPlaylist } = useSongMenuPlaylists({ ... });
 * ```
 */
export function useSongMenuPlaylists({
  playlistId,
  sources,
  target,
  notify,
  selectionLabel,
}: {
  playlistId: string | undefined;
  sources: MusicSource[];
  target: Song[];
  notify: SongMenuNotify;
  selectionLabel: string;
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [newPlaylistOpen, setNewPlaylistOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const store = (() => {
      try {
        return getPlaylistStore();
      } catch {
        return null;
      }
    })();
    if (!store) return;

    const sortByName = (list: Playlist[]) =>
      [...list].sort((a, b) => a.name.localeCompare(b.name));

    store.getAll().then((next) => {
      if (!cancelled) setPlaylists(sortByName(next));
    });

    const offAdded = store.onAdded((playlist) =>
      setPlaylists((prev) =>
        prev.some((p) => p.id === playlist.id)
          ? prev
          : sortByName([...prev, playlist])
      )
    );
    const offUpdated = store.onUpdated((playlist) =>
      setPlaylists((prev) =>
        sortByName(prev.map((p) => (p.id === playlist.id ? playlist : p)))
      )
    );
    const offDeleted = store.onDeleted((playlist) =>
      setPlaylists((prev) => prev.filter((p) => p.id !== playlist.id))
    );
    const offCleared = store.onStoreCleared(() => setPlaylists([]));

    return () => {
      cancelled = true;
      offAdded();
      offUpdated();
      offDeleted();
      offCleared();
    };
  }, []);

  /**
   * Playlists synced from a read-only source can't take new songs, and the
   * reserved favorites playlist is already covered by the favorites action.
   */
  const editablePlaylists = useMemo(
    () =>
      playlists.filter(
        (p) => p.id !== FAVORITES_PLAYLIST_ID && !isPlaylistReadOnly(p, sources)
      ),
    [playlists, sources]
  );

  /**
   * The playlist the surface was opened from, when it names one, so the menu
   * can take songs back out of it.
   */
  const currentPlaylist = useMemo(
    () => playlists.find((playlist) => playlist.id === playlistId),
    [playlists, playlistId]
  );
  const playlistReadOnly =
    currentPlaylist !== undefined &&
    isPlaylistReadOnly(currentPlaylist, sources);

  /** Add every selected song to an existing playlist. */
  const addToPlaylist = useCallback(
    async (id: string) => {
      await addSongsToPlaylist(
        id,
        target.map((s) => s.id)
      );
    },
    [target]
  );

  /**
   * Create a playlist from the selection. Playlists live in the app's own
   * store; a source that can persist playlists also gets a written copy
   * (savePlaylist decides that from the source's capabilities).
   */
  const createPlaylist = useCallback(
    async (name: string) => {
      const saved = await savePlaylist({
        name,
        songs: target.map((s) => ({ songId: s.id, addedAt: Date.now() })),
      });
      notify("success", t("playlist.created", [saved.name]), selectionLabel, {
        children: t("common.view"),
        onClick: () => navigate(`/playlists?playlist=${saved.id}`),
      });
    },
    [target, notify, t, selectionLabel, navigate]
  );

  return {
    editablePlaylists,
    playlistReadOnly,
    newPlaylistOpen,
    setNewPlaylistOpen,
    addToPlaylist,
    createPlaylist,
  };
}
