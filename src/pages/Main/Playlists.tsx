import { useEffect, useMemo, useState } from "react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { setCurrentNavSongs } from "@/components/editor";
import { useIsCompact, useIsMobile } from "@/hooks/useIsMobile";
import { favoritesThenName, usePlaylistList } from "@/hooks/usePlaylistList";
import { getSourcesStore } from "@/core/ports";
import {
  addSongsToPlaylist,
  deletePlaylist,
  moveSongInPlaylist,
  removeSongFromPlaylist,
  savePlaylist,
} from "@/core/playlists";
import { isPlaylistReadOnly } from "@/core/playlists";
import { wmmBus } from "@/events";
import { SongSearchPanel } from "@/components/song-search";
import { useHiddenSongs, useShufflePlay, useSongs } from "@/hooks";
import { useLocation, useNavigate, useOutletContext, useSearchParams } from "react-router";
import type { MainContext } from "@/layout";
import type { MusicSource, Playlist, Song } from "@/models";
import { cn } from "cn";
import { useDetailPane } from "@/lib/router/useDetailPane";
import { NewPlaylistDialog } from "@/components/new-playlist-dialog";
import { SidebarPlaylistTracks } from "@/components/library-sidebar";
import { useTranslation } from "@/i18n";
import {
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import {
  DeletePlaylistDialog,
  PlaylistEmptyState,
  PlaylistHeader,
  PlaylistListColumn,
  PlaylistSidebarList,
  PlaylistTrackList,
  usePlaylistAddSearch,
} from "./playlist-view";

/**
 * Playlists view: the user's playlists on the left, the selected playlist's
 * tracks on the right. Phones show one column at a time, like the artist
 * view.
 */
export function Playlists({
  compact = false,
}: {
  compact?: boolean;
} = {}) {
  //#region State
  const { t } = useTranslation();
  const { songs } = useSongs();
  const { hiddenSongIds } = useHiddenSongs();
  const [selectedId, setSelectedId] = useState<string>();
  const [searchParams] = useSearchParams();
  // Set when the sidebar opened a playlist, so the full view lands on it.
  const requestedPlaylistId = searchParams.get("playlist") ?? undefined;  const [nowPlayingSongId, setNowPlayingSongId] = useState<string>();
  const [mobileShowingList, setMobileShowingList] = useDetailPane();
  // The inline title form tracks the open playlist's name (and picks up the
  // rename after a save). `selected` is declared below with the other
  // derived values, so the sync effect lives with the page effects.
  const [addQuery, setAddQuery] = useState("");
  const [renameValue, setRenameValue] = useState("");
  // Deletion is destructive and un-creatable, so it asks first. Held as the
  // pending playlist's id so the trash in the list can target any playlist.
  const [pendingDeleteId, setPendingDeleteId] = useState<string>();
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [newPlaylistOpen, setNewPlaylistOpen] = useState(false);
  // Sidebar only: the playlist opened inside the panel. The list and the
  // tracks share this one component, so the drill-down is local state rather
  // than a prop the shell has to thread back in.
  const [openPlaylistId, setOpenPlaylistId] = useState<string>();
  const shufflePlay = useShufflePlay();
  const isCompact = useIsCompact();
  const isMobile = useIsMobile();
  // Absent when the sidebar renders this view directly instead of through an
  // outlet, which is why it is read defensively rather than destructured.
  const activeMode = useOutletContext<MainContext | null>()?.activeMode;
  // The sidebar renders this view outside the outlet, where neither the outlet
  // context nor the child route's params are reachable, so the pathname is the
  // only edit-mode signal available there.
  const location = useLocation();
  const { pathname } = location;
  const navigate = useNavigate();
  const [compactEditing, setCompactEditing] = useState(false);
  const [compactFilter, setCompactFilter] = useState("");
  const editMode =
    activeMode === "edit" ||
    pathname.endsWith("/edit") ||
    (isCompact && compactEditing);
  //#endregion

  // The sidebar's `?playlist=` request is applied during render rather than in
  // an effect, so the first paint already shows the requested playlist.
  const [syncedRequestedId, setSyncedRequestedId] = useState(requestedPlaylistId);
  if (requestedPlaylistId && syncedRequestedId !== requestedPlaylistId) {
    setSyncedRequestedId(requestedPlaylistId);
    setSelectedId(requestedPlaylistId);
  }

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 150, tolerance: 5 },
    }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );
  //#endregion

  //#region Data
  const playlists = usePlaylistList({
    sort: favoritesThenName,
    reloadOn: ["wmm.playlists.imported"],
  });

  const songsById = useMemo(() => {
    const map = new Map<string, Song>();
    for (const song of songs) map.set(song.id, song);
    return map;
  }, [songs]);

  const selected = playlists.find((p) => p.id === selectedId);

  // Playlists synced from a source that cannot write playlists (e.g. a
  // Subsonic server) are shown but not editable.
  const [sources, setSources] = useState<MusicSource[]>([]);
  useEffect(() => {
    let cancelled = false;
    getSourcesStore()
      .getSources()
      .then((next) => {
        if (!cancelled) setSources(next);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [playlists]);
  const selectedReadOnly = selected
    ? isPlaylistReadOnly(selected, sources)
    : false;
  // Structural edits (rename, reorder, add/remove songs) need an editable
  // playlist in edit mode.
  const canEdit = editMode && !selectedReadOnly;

  // The inline title form tracks the open playlist's name (and picks up the
  // rename after a save).
  const nameKey = `${selected?.id}|${selected?.name}`;
  const [syncedNameKey, setSyncedNameKey] = useState(nameKey);
  if (syncedNameKey !== nameKey) {
    setSyncedNameKey(nameKey);
    setRenameValue(selected?.name ?? "");
  }

  // Entries whose song is no longer in the library are skipped rather than
  // rendered as gaps, and a hidden song is left out of the list it was hidden
  // from.
  const tracks = useMemo(
    () =>
      (selected?.songs ?? [])
        .map((entry) => songsById.get(entry.songId))
        .filter((song): song is Song => Boolean(song))
        .filter((song) => !hiddenSongIds.has(song.id)),
    [selected, songsById, hiddenSongIds]
  );

  const addSearch = usePlaylistAddSearch({
    query: addQuery,
    songs,
    tracks,
    hiddenSongIds,
  });

  // The editor dock's prev/next walks the open playlist's tracks. The dock
  // portals elsewhere, so the page hands it the list via the nav context;
  // publishing nothing on unmount avoids walking a stale list.
  useEffect(() => {
    setCurrentNavSongs(tracks);
    return () => setCurrentNavSongs([]);
  }, [tracks]);

  /**
   * Remove tracks from the open playlist. Multi-selection: the context menu
   * publishes the selection, so remove every selected song that is in the
   * playlist. Persists through the store, which also updates the on-source
   * artifact for sources that write playlists.
   */
  async function removeTracks(songIds: string[]): Promise<void> {
    if (!selected) return;
    const present = new Set(tracks.map((t) => t.id));
    for (const songId of songIds) {
      if (!present.has(songId)) continue;
      await removeSongFromPlaylist(selected.id, songId);
    }
  }

  /** Rename the open playlist from the inline title form. */
  async function renamePlaylist(name: string): Promise<void> {
    if (!selected) return;
    await savePlaylist({ id: selected.id, name });
  }

  /**
   * Commit the inline title when it changed. Runs on Enter and on blur, so
   * leaving the field or pressing Done both persist the name.
   */
  function commitRename(): void {
    if (!selected) return;
    const trimmed = renameValue.trim();
    if (!trimmed || trimmed === selected.name) return;
    void renamePlaylist(trimmed);
  }

  /** Delete the pending-picked playlist and clear the selection if it was open. */
  async function deletePending(): Promise<void> {
    if (!pendingDeleteId) return;
    const id = pendingDeleteId;
    setPendingDeleteId(undefined);
    setDeleteDialogOpen(false);
    if (selectedId === id) setSelectedId(undefined);
    await deletePlaylist(id);
  }
  //#endregion

  // Rendered by both the full view and the sidebar's compact list, which
  // returns before the full view's markup.
  const deleteDialog = (
    <DeletePlaylistDialog
      open={deleteDialogOpen}
      onOpenChange={setDeleteDialogOpen}
      playlistName={playlists.find((p) => p.id === pendingDeleteId)?.name ?? ""}
      onConfirm={() => void deletePending()}
    />
  );

  //#region Global event handlers
  useEffect(() => {
    const sub = wmmBus.on("wmm.playback.started", (payload) => {
      if (payload?.songId) setNowPlayingSongId(payload.songId);
    });

    return () => {
      sub();
    };
  }, []);
  //#endregion

  //#region Interactivity handlers
  /** Single-click in edit mode: open the quick edit dock for the song. */
  function quickEditSong(song: Song): void {
    wmmBus.publish("wmm.ui.selectionChanged", { songIds: [song.id] });
  }

  /** Double-click in edit mode: open the song's advanced editor. */
  function editSong(song: Song): void {
    wmmBus.invoke("wmm.library.song.edit", { songId: song.id });
  }

  function playSongs(list: Song[]): void {
    const ids = list.map((song) => song.id);
    if (!ids.length) return;
    wmmBus.invoke("wmm.playback.playQueue", { songIds: ids });
    wmmBus.invoke("wmm.playback.playSong", { songId: ids[0] });
  }

  /** Play one track with the playlist as the queue, so next/prev stay in it. */
  function playTrack(song: Song): void {
    const ids = tracks.map((entry) => entry.id);
    if (ids.length) wmmBus.invoke("wmm.playback.playQueue", { songIds: ids });
    wmmBus.invoke("wmm.playback.playSong", { songId: song.id });
  }

  function shuffleSongs(list: Song[]): void {
    shufflePlay(list.map((song) => song.id));
  }

  /** Drop: move the dragged song to where the target song sits. */
  function onDragEnd({ active, over }: DragEndEvent): void {
    if (!selected || !over || active.id === over.id) return;
    void moveSongInPlaylist(selected.id, String(active.id), String(over.id));
  }

  /** Create an empty playlist and open it. */
  async function createPlaylist(name: string): Promise<void> {
    const created = await savePlaylist({ name, songs: [] });
    setSelectedId(created.id);
    setAddQuery("");
    setMobileShowingList(false);
  }

  function selectPlaylist(playlist: Playlist): void {
    setSelectedId(playlist.id);
    setAddQuery("");
    setMobileShowingList(false);
  }

  /**
   * Enter or leave playlist edit mode from either header.
   *
   * Compact layouts keep the mode in `compactEditing`; wider ones use the
   * `/playlists/edit` route. Leaving a route-level mode needs a navigation,
   * and the open playlist lives in the location state, so it is carried over.
   */
  function toggleEditMode(): void {
    // The button suppresses focus, so blur may not fire.
    commitRename();

    if (editMode) {
      setCompactEditing(false);
      if (activeMode === "edit" || pathname.endsWith("/edit")) {
        navigate(
          { pathname: "/playlists/playback", search: "" },
          {
            state: {
              ...(location.state as object),
              detailPane: true,
            },
          }
        );
      }
      return;
    }

    if (isCompact) {
      setCompactEditing(true);
      return;
    }

    navigate("/playlists/edit");
  }
  //#endregion

  if (compact) {
    // The sidebar shows one playlist at a time: the list, or the open
    // playlist's tracks with a back button.
    if (openPlaylistId) {
      return (
        <SidebarPlaylistTracks
          playlistId={openPlaylistId}
          onBack={() => setOpenPlaylistId(undefined)}
        />
      );
    }

    return (
      <PlaylistSidebarList
        playlists={playlists}
        sources={sources}
        editMode={editMode}
        filter={compactFilter}
        onFilterChange={setCompactFilter}
        onNew={() => setNewPlaylistOpen(true)}
        onOpen={setOpenPlaylistId}
        onDeleteRequest={(playlistId) => {
          setPendingDeleteId(playlistId);
          setDeleteDialogOpen(true);
        }}
      >
        <NewPlaylistDialog
          open={newPlaylistOpen}
          onOpenChange={setNewPlaylistOpen}
          onCreate={createPlaylist}
        />

        {deleteDialog}
      </PlaylistSidebarList>
    );
  }

  return (
    <div className="h-full w-full flex">
      <div
        className={cn(
          "shrink-0 border-r flex flex-col min-h-0",
          isMobile ? "w-full" : "w-60",
          isMobile && !mobileShowingList && "hidden"
        )}
      >
        <PlaylistListColumn
          playlists={playlists}
          sources={sources}
          selectedId={selectedId}
          editMode={editMode}
          isCompact={isCompact}
          compactEditing={compactEditing}
          onSelect={selectPlaylist}
          onDeleteRequest={(playlistId) => {
            setPendingDeleteId(playlistId);
            setDeleteDialogOpen(true);
          }}
          onNew={() => setNewPlaylistOpen(true)}
          onToggleEdit={toggleEditMode}
        />
      </div>

      <div
        className={cn(
          "flex-1 flex flex-col min-h-0 min-w-0",
          isMobile && mobileShowingList && "hidden"
        )}
      >
        {selected ? (
          <>
            <PlaylistHeader
              selected={selected}
              trackCount={tracks.length}
              canEdit={canEdit}
              editMode={editMode}
              isCompact={isCompact}
              isMobile={isMobile}
              selectedReadOnly={selectedReadOnly}
              renameValue={renameValue}
              onRenameChange={setRenameValue}
              onCommitRename={commitRename}
              onBack={() => setMobileShowingList(true)}
              onPlayAll={() => playSongs(tracks)}
              onShuffle={() => shuffleSongs(tracks)}
              onToggleEdit={toggleEditMode}
            />

            {!selectedReadOnly && (
              <div className={cn("shrink-0 pb-2", isCompact ? "px-3" : "px-5")}>
                <SongSearchPanel
                  className="max-w-md"
                  query={addQuery}
                  onQueryChange={setAddQuery}
                  title={t("playlist.add")}
                  ariaLabel={t("search.songsToAdd")}
                  songs={addSearch.songs}
                  artists={addSearch.artists}
                  albums={addSearch.albums}
                  genres={addSearch.genres}
                  onAddSong={(song) =>
                    void addSongsToPlaylist(selected.id, [song.id])
                  }
                  onAddGenre={(genre) =>
                    void addSongsToPlaylist(
                      selected.id,
                      songs
                        .filter((song) => song.genre === genre.name)
                        .map((song) => song.id)
                    )
                  }
                  onAddArtist={(artist) =>
                    void addSongsToPlaylist(
                      selected.id,
                      addSearch.songIdsForArtist(artist.name)
                    )
                  }
                  onAddAlbum={(album) =>
                    void addSongsToPlaylist(
                      selected.id,
                      addSearch.songIdsForAlbum(album.album, album.artist)
                    )
                  }
                />
              </div>
            )}

            <ScrollArea className="flex-1 min-h-0">
              <div className={cn("pb-6", isCompact ? "px-3" : "px-5")}>
                <PlaylistTrackList
                  tracks={tracks}
                  canEdit={canEdit}
                  nowPlayingSongId={nowPlayingSongId}
                  activeMode={activeMode}
                  sensors={sensors}
                  addQueryActive={Boolean(addQuery.trim())}
                  onDragEnd={onDragEnd}
                  onPlay={playTrack}
                  onQuickEdit={quickEditSong}
                  onEdit={editSong}
                  onRemove={(songId) => void removeTracks([songId])}
                />
              </div>
            </ScrollArea>
          </>
        ) : (
          <PlaylistEmptyState />
        )}
      </div>

      <NewPlaylistDialog
        open={newPlaylistOpen}
        onOpenChange={setNewPlaylistOpen}
        onCreate={createPlaylist}
      />

      {deleteDialog}
    </div>
  );
}
