import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useSourceSongs, useSongs } from "@/hooks";
import { selectors } from "@/core/browsing";
import { ScrollArea } from "@/components/ui/scroll-area";
import { AlbumCard } from "@/components/album-card";
import { useOutletContext } from "react-router";
import type { Album, Song } from "@/models";
import type { MainContext } from "./MainLayout";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Toggle } from "@/components/ui/toggle";
import { ArrowDownAZ, ArrowUpAZ, GalleryHorizontal, Grid2x2, Volume2, X } from "lucide-react";
import { useIsCompact, useIsPhoneLandscape } from "@/hooks/useIsMobile";
import { formatTrackDuration } from "@/core/format";
import { AlphabetScrubber } from "@/components/alphabet-scrubber";
import { buildAlphabet, buildLetterIndex, scrollListToIndex } from "@/core/ui";
import { wmmBus } from "@/events";
import { TanstackSongTable } from "@/components/song-table";
import { TrackItem } from "@/components/track-item";
import { DraggableSongs } from "@/components/library-sidebar";
import { ItemGroup } from "@/components/ui/item";
import { CoverFlow, type CoverFlowItem } from "@/components/ui/CoverFlow";
import { NoArtworkDisc } from "@/components/ui/no-artwork-disc";
import { AlbumArtImage } from "@/components/album-art-image";
import { ThumbnailSize } from "@/lib";
import { AlbumDetailModal } from "@/components/album-modal";
import { useTranslation } from "@/i18n";

export function Albums() {
  //#region State
  const { t, language } = useTranslation();
  const isCompact = useIsCompact();
  const isPhoneLandscape = useIsPhoneLandscape();
  const [flippedIndex, setFlippedIndex] = useState<number | null>(null);
  const { filteredSongs } = useSongs();
  const { setQuery } = useSongs();
  const { setSort, activeMode, selectedSourceIds } = useOutletContext<MainContext>();
  const [albumSort] = useState<{
    selector: (song: Song) => void;
    desc: boolean;
  }>({
    selector: selectors.album,
    desc: false,
  });
  const [nowPlayingSongId, setNowPlayingSongId] = useState<string>();
  const [selectedAlbumIndex, setSelectedAlbumIndex] = useState<number>(0);
  const [viewMode, setViewMode] = useState<"grid" | "coverflow">("grid");
  // Playback-mode album modal (single click). Edit mode keeps selecting the
  // album's songs for the editor dock instead.
  const [albumModal, setAlbumModal] = useState<Album | undefined>();
  const [sortField, setSortField] = useState<"album" | "artist">("album");
  const [sortDesc, setSortDesc] = useState<boolean>(false);
  const sortFieldLabels = {
    album: "library.albumTitle",
    artist: "metadata.artist",
  } as const;
  //#endregion

  //#region Helpers
  useEffect(() => {
    setQuery({ sort: albumSort });
    setSort(albumSort);
  }, [setQuery, setSort, albumSort]);

  useEffect(() => {
    const selector =
      sortField === "album" ? selectors.album : selectors.artist;

    const sort = { selector, desc: sortDesc };

    setQuery({ sort });
    setSort(sort);
  }, [sortField, sortDesc, setQuery, setSort]);

  // Source chips narrow the already-filtered list; an empty selection keeps
  // every song. A selected sync device contributes its on-device tracks,
  // which are never imported into the library.
  const deviceSongs = useSourceSongs(selectedSourceIds);
  const visibleSongs = useMemo(() => {
    const base =
      selectedSourceIds.length === 0
        ? filteredSongs
        : filteredSongs.filter((song) => selectedSourceIds.includes(song.sourceId));
    return deviceSongs.length === 0 ? base : [...base, ...deviceSongs];
  }, [filteredSongs, selectedSourceIds, deviceSongs]);

  const albums = useMemo(() => {
    const map = new Map<string, Album>();

    for (const song of visibleSongs) {
      const title = song.album || t("library.unknownAlbum");
      const artist = song.artist || t("common.unknownArtist");
      const key = `${title}-${artist}`;

      if (!map.has(key)) {
        map.set(key, {
          id: key,
          title,
          artist,
          pictureSongId: song.id,
          songs: [song],
        });
      } else {
        map.get(key)!.songs.push(song);
      }
    }

    return Array.from(map.values());
  }, [visibleSongs, t]);

  const gridRef = useRef<HTMLDivElement>(null);
  const letterIndex = useMemo(
    () => buildLetterIndex(albums.map((a) => (sortField === "album" ? a.title : a.artist))),
    [albums, sortField],
  );
  const availableLetters = useMemo(() => new Set(letterIndex.keys()), [letterIndex]);
  const alphabet = useMemo(
    () => buildAlphabet(letterIndex.keys(), language),
    [letterIndex, language]
  );

  const coverFlowItems = useMemo<CoverFlowItem[]>(
    () =>
      albums.map((a) => ({
        id: a.id,
        image: a.pictureSongId ?? "",
        title: a.title,
        subtitle: a.artist,
      })),
    [albums],
  );
  //#endregion

  //#region Interactivity handlers
  function handleAlbumCardClick(album: Album) {
    if (activeMode !== "edit") {
      // Playback mode: show the album (art, actions, tracks) in a modal
      // rather than jumping into the editor.
      setAlbumModal(album);
      return;
    }

    const ids = album.songs.map((s) => s.id);
    wmmBus.publish("wmm.ui.editorModeChanged", { mode: "edit" });
    wmmBus.publish("wmm.ui.selectionChanged", { songIds: ids });
  }

  function handleAlbumCardDoubleClick(album: Album) {
    if (activeMode !== "edit") {
      wmmBus.invoke("wmm.playback.playQueue", {
        songIds: albums[selectedAlbumIndex].songs.map((s) => s.id),
      });
      wmmBus.invoke("wmm.playback.playSong", { songId: album.songs[0].id });
    } else {
      // Layout is already in edit mode: the Editor (albums mode) is mounted
      // with the wmm.library.song.edit handler registered, so opening the
      // album's advanced editor is deterministic — no navigation needed.
      const firstSong = album.songs[0];
      if (firstSong) {
        wmmBus.invoke("wmm.library.song.edit", { songId: firstSong.id });
      }
      return;
    }
    // Not in edit mode: never start playback. Just select the album's songs
    // (same as a single click) so the drawer shows the album contents.
    wmmBus.publish("wmm.ui.selectionChanged", {
      songIds: album.songs.map((s) => s.id),
    });
  }

  function handleSongDoubleClicked(song: Song) {
    if (activeMode !== "edit") {
      // In playback mode, double-click plays the album queue + this song.
      wmmBus.invoke("wmm.playback.playQueue", {
        songIds: albums[selectedAlbumIndex].songs.map((s) => s.id),
      });
      wmmBus.invoke("wmm.playback.playSong", { songId: song.id });
    } else {
      // In edit mode (album clicked or app in edit mode), the song table is the
      // edit surface for the selected album, so double-clicking a song opens the
      // advanced editor.
      wmmBus.invoke("wmm.library.song.edit", { songId: song.id });
    }
  }
  //#endregion

  //#region Global event handlers
  useEffect(() => {
    const playbackSub = wmmBus.on("wmm.playback.started", (payload) => {
      if (payload?.songId) setNowPlayingSongId(payload.songId);
    });

    return () => {
      playbackSub();
    };
  }, []);
  //#endregion

  const coverFlow = (
    <CoverFlow
      items={coverFlowItems}
      itemWidth={220}
      itemHeight={220}
      centerGap={160}
      stackSpacing={50}
      initialIndex={selectedAlbumIndex}
      onIndexChange={(index) => {
        setSelectedAlbumIndex(index);
        // Keep the flip when the index settles on the album that was just
        // flipped; clear it when the carousel moves to a different album.
        setFlippedIndex((current) => (current === index ? current : null));
      }}
      enableReflection={!isPhoneLandscape}
      flippedIndex={isPhoneLandscape ? flippedIndex : null}
      activateOnSnap={isPhoneLandscape}
      onBackgroundClick={() => setFlippedIndex(null)}
      renderBack={
        isPhoneLandscape
          ? (_, index) => (
              <ol
                className="h-full touch-pan-y overflow-y-auto overscroll-contain pt-1 pb-4 text-left"
                onClick={(e) => {
                  e.stopPropagation();
                  // Space below the tracks flips the album back, so the whole
                  // face is a target rather than only the trailing spacer.
                  if (e.target === e.currentTarget) setFlippedIndex(null);
                }}
              >
                {(albums[index]?.songs ?? []).map((song) => (
                  <li key={song.id}>
                    <button
                      type="button"
                      className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs active:bg-white/10"
                      onClick={() => {
                        const songIds = (albums[index]?.songs ?? []).map((s) => s.id);
                        wmmBus.invoke("wmm.playback.playQueue", {
                          songIds,
                        });
                        wmmBus.invoke("wmm.playback.playSong", {
                          songId: song.id,
                        });
                      }}
                    >
                      <span className="flex w-5 shrink-0 justify-end tabular-nums text-white/50">
                        {song.id === nowPlayingSongId ? (
                          <Volume2 className="size-3.5 text-accent" />
                        ) : (
                          (song.track ?? "")
                        )}
                      </span>
                      <span
                        className={
                          song.id === nowPlayingSongId
                            ? "min-w-0 flex-1 truncate font-semibold text-accent"
                            : "min-w-0 flex-1 truncate text-white"
                        }
                      >
                        {song.title}
                      </span>
                      <span className="shrink-0 tabular-nums text-white/50">
                        {formatTrackDuration(song.duration)}
                      </span>
                    </button>
                  </li>
                ))}
                <li
                  aria-label={t("library.flipBack")}
                  className="h-16"
                  onClick={() => setFlippedIndex(null)}
                />
              </ol>
            )
          : undefined
      }
      onItemClick={(_, index) => {
        if (isPhoneLandscape) {
          setFlippedIndex((current) => (current === index ? null : index));
          return;
        }
        // Cover flow only centres the tapped album; it never opens the album
        // panel, which belongs to the grid card.
        setSelectedAlbumIndex(index);
      }}
      renderImage={({ src, className }) => (
        <AlbumArtImage
          songId={src || undefined}
          thumbSize={ThumbnailSize.thumb512}
          className={className}
          fallback={<NoArtworkDisc />}
        />
      )}
    />
  );

  return (
    <div className="h-full w-full flex flex-col">
      <div className="flex items-center justify-between py-2 border-b mb-2 px-3">
        <Tabs
          value={viewMode}
          onValueChange={(v) => setViewMode(v as "grid" | "coverflow")}
          className="w-auto"
        >
          <TabsList>
            <TabsTrigger value="grid">
              <Grid2x2 /> {t("library.viewGrid")}
            </TabsTrigger>
            <TabsTrigger value="coverflow">
              <GalleryHorizontal /> {t("library.viewCoverFlow")}
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="flex items-center gap-3">
          <div className="bg-muted flex border border-foreground/15 rounded-md">
            <Select value={sortField} onValueChange={(v) => setSortField(v as "album" | "artist")}>
              <SelectTrigger className="w-35">
                <SelectValue>{t(sortFieldLabels[sortField])}</SelectValue>
              </SelectTrigger>

              <SelectContent>
                <SelectItem value="album">{t("library.albumTitle")}</SelectItem>
                <SelectItem value="artist">{t("metadata.artist")}</SelectItem>
              </SelectContent>
            </Select>
            <Toggle
              pressed={sortDesc}
              onPressedChange={(p) => setSortDesc(p)}
              className="px-3 py-1 aria-pressed:bg-transparent"
            >
              {sortDesc ? <ArrowDownAZ className="h-4 w-4" /> : <ArrowUpAZ className="h-4 w-4" />}
            </Toggle>
          </div>
        </div>
      </div>

      {viewMode === "grid" && (
        <div className="relative flex-1 min-h-0 min-w-0">
          <ScrollArea ref={gridRef} className="h-full min-w-0 overflow-auto">
            <div
              className="
                grid
                grid-cols-2
                sm:grid-cols-3
                md:grid-cols-4
                lg:grid-cols-5
                xl:grid-cols-6
                p-3 gap-3
              "
            >
              {albums.map((a) => (
                <DraggableSongs
                  key={`${a.title}-${a.artist}`}
                  dragId={`album:${a.title}:${a.artist}`}
                  label={a.title}
                  sublabel={a.artist}
                  songIds={a.songs.map((song) => song.id)}
                >
                  <AlbumCard
                    album={a}
                    onClick={handleAlbumCardClick}
                    onDoubleClick={handleAlbumCardDoubleClick}
                  />
                </DraggableSongs>
              ))}
            </div>
          </ScrollArea>
          <AlphabetScrubber
            availableLetters={availableLetters}
            letters={alphabet}
            letterIndex={letterIndex}
            itemCount={albums.length}
            className={isCompact ? "right-0" : "right-3"}
            autoHide={isCompact}
            hoverOnly={!isCompact}
            reversed={sortDesc}
            scrollRef={gridRef}
            onSelect={(letter) =>
              scrollListToIndex(gridRef.current, letterIndex.get(letter) ?? 0, albums.length)
            }
          />
        </div>
      )}
      {viewMode === "coverflow" && (
        <>
          {isPhoneLandscape ? (
            createPortal(
              <div className="fixed inset-0 z-overlay bg-background pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)]">
                <button
                  type="button"
                  aria-label={t("common.exitFullScreen")}
                  className="absolute right-2 bottom-2 z-chrome flex size-9 items-center justify-center rounded-full bg-secondary/80 text-foreground"
                  onClick={() => {
                    setFlippedIndex(null);
                    setViewMode("grid");
                  }}
                >
                  <X className="size-5" />
                </button>
                {coverFlow}
              </div>,
              document.body,
            )
          ) : (
            <div className="relative h-80 shrink-0">{coverFlow}</div>
          )}
          {albums.length > 1 && !isPhoneLandscape && (
            <div className="scrollbar-slider mt-2">
              <Slider
                aria-label={t("library.scrollAlbums")}
                min={0}
                max={albums.length - 1}
                step={1}
                value={[Math.min(selectedAlbumIndex, albums.length - 1)]}
                onValueChange={(v) => setSelectedAlbumIndex(Array.isArray(v) ? v[0] : v)}
              />
            </div>
          )}
          {!isPhoneLandscape && (
            <ScrollArea className="flex-1 min-h-0">
              {isCompact ? (
                <ItemGroup className="mx-auto w-full max-w-3xl gap-0! pr-3 has-data-[size=sm]:gap-0! has-data-[size=xs]:gap-0!">
                  {(albums[selectedAlbumIndex]?.songs ?? []).map((song, i) => (
                    <TrackItem
                      key={song.id}
                      song={song}
                      index={i}
                      size="sm"
                      showArtwork
                      isPlaying={nowPlayingSongId === song.id}
                      onClick={handleSongDoubleClicked}
                      onDoubleClick={handleSongDoubleClicked}
                    />
                  ))}
                </ItemGroup>
              ) : (
                <TanstackSongTable
                  songs={albums[selectedAlbumIndex]?.songs ?? []}
                  selectedSongIds={nowPlayingSongId ? [nowPlayingSongId] : []}
                  onSongDoubleClicked={handleSongDoubleClicked}
                  isEditMultiple={false}
                />
              )}
            </ScrollArea>
          )}
        </>
      )}

      <AlbumDetailModal
        album={albumModal}
        open={albumModal !== undefined}
        onOpenChange={(next) => {
          if (!next) setAlbumModal(undefined);
        }}
      />
    </div>
  );
}
