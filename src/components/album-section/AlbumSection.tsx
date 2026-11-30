import type { Album, Song } from "@/models";
import { cn } from "cn";
import { Play, Pencil, Shuffle } from "lucide-react";
import { useTranslation } from "@/i18n";
import { wmmBus } from "@/events";
import { ThumbnailSize } from "@/lib";
import {
  albumGenre,
  albumPictureSong,
  albumYear,
  artistGradient,
  trackSorted,
} from "@/lib/albums/albumDisplay";
import { AlbumArtImage } from "@/components/album-art-image";
import { MoreActionsButton } from "@/components/more-actions-button";
import { SongContextMenu } from "@/components/song-context-menu";
import { TrackItem } from "@/components/track-item";
import { Button } from "@/components/ui/button";
import { ItemGroup } from "@/components/ui/item";

/**
 * One album of an artist's stacked detail column: artwork, a sticky
 * title/meta row with its actions, then the album's tracks underneath.
 */
export function AlbumSection({
  album,
  stickyTop = "top-0",
  isCompact = false,
  activeMode,
  nowPlayingSongId,
  onPlay,
  onShuffle,
  onEdit,
  onEditSong,
  onToggleSong,
  selectedSongIds,
  onArtDoubleClick,
}: {
  album: Album;
  /** Sticky offset class for the title row (below an artist header when grouped). */
  stickyTop?: string;
  /** Narrow screen: smaller artwork, so the title row keeps usable width. */
  isCompact?: boolean;
  activeMode: string | undefined;
  nowPlayingSongId: string | undefined;
  onPlay: () => void;
  onShuffle: () => void;
  onEdit: () => void;
  /** Edit a single song (double-click / per-track action in edit mode). */
  onEditSong: (song: Song) => void;
  /** Edit mode single-click: add or remove this song from the selection. */
  onToggleSong: (song: Song) => void;
  /** Songs currently picked in edit mode. */
  selectedSongIds: string[];
  /** Double-click the art: play the album (edit mode: open the album editor). */
  onArtDoubleClick: () => void;
}) {
  const { t } = useTranslation();
  const songs = trackSorted(album);
  const meta = [albumGenre(album), albumYear(album)]
    .filter((v) => v !== undefined && v !== null && v !== "")
    .join(" · ");

  /** Play this album's queue starting at `song`. */
  function playSong(song: Song) {
    wmmBus.invoke("wmm.playback.playQueue", {
      songIds: songs.map((s) => s.id),
    });
    wmmBus.invoke("wmm.playback.playSong", { songId: song.id });
  }

  return (
    <section className="mt-4">
      <SongContextMenu songs={album.songs}>
        <div className="contents">
          <div
            className={cn("w-44", isCompact && "w-32 self-start")}
            onDoubleClick={onArtDoubleClick}
            title={t("playback.playAlbum")}
          >
            <div className="aspect-square rounded-lg overflow-hidden border bg-muted shadow-sm">
              <AlbumArtImage
                songId={album.pictureSongId ?? albumPictureSong(album)?.id}
                thumbSize={ThumbnailSize.thumb512}
                className="w-full h-full object-cover"
                fallback={
                  <div
                    className="w-full h-full flex flex-col items-center justify-center text-center"
                    style={{ background: artistGradient(album.title) }}
                  >
                    <div className="font-semibold text-[13px] truncate px-2 text-white">
                      {album.title}
                    </div>
                    <div className="text-xs px-2 text-white">
                      {album.artist}
                    </div>
                  </div>
                }
              />
            </div>
          </div>

          <div
            className={cn(
              "sticky z-sticky bg-background py-2 flex items-end gap-3",
              stickyTop
            )}
          >
            <div className="flex-1 min-w-0">
              <div className="truncate text-xl font-bold">{album.title}</div>
              <div className="text-sm text-muted-foreground truncate">
                {meta || album.artist}
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {activeMode === "edit" ? (
                <Button
                  size="icon"
                  variant="ghost"
                  title={t("library.editAlbum")}
                  onClick={onEdit}
                >
                  <Pencil />
                </Button>
              ) : (
                <>
                  <Button
                    size="icon"
                    variant="ghost"
                    title={t("playback.play")}
                    onClick={onPlay}
                  >
                    <Play className="fill-current" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    title={t("playback.shuffle")}
                    onClick={onShuffle}
                  >
                    <Shuffle />
                  </Button>
                </>
              )}
              <MoreActionsButton
                items={
                  activeMode === "edit"
                    ? [{ label: t("library.editAlbum"), onClick: onEdit }]
                    : [
                      { label: t("playback.playAlbum"), onClick: onPlay },
                      {
                        label: t("playback.shuffleAlbum"),
                        onClick: onShuffle,
                      },
                    ]
                }
              />
            </div>
          </div>
        </div>
      </SongContextMenu>

      <ItemGroup
        className={cn(
          "mt-1 gap-0! has-data-[size=sm]:gap-0! has-data-[size=xs]:gap-0! divide-y divide-border",
          // The right inset reserves room for the A-Z scrubber, which only
          // overlays the list on wide layouts. On compact it just made the
          // rows stop short of the album's action buttons above them.
          isCompact ? "pr-0" : "pr-7"
        )}
      >
        {songs.map((song, i) => (
          <div key={song.id}>
            <TrackItem
              song={song}
              index={i}
              size="sm"
              showMeta={false}
              menuSongs={album.songs}
              isPlaying={nowPlayingSongId === song.id}
              // Playback mode: tap/click plays. Edit mode: the row isn't a
              // play affordance — double-click opens that song's editor.
              // Compact (phone/tablet) has no hover and no double-tap, so a
              // single tap plays there; desktop keeps double-click.
              onPlay={activeMode === "edit" ? undefined : () => playSong(song)}
              onClick={
                activeMode === "edit"
                  ? () => onToggleSong(song)
                  : isCompact
                    ? () => playSong(song)
                    : undefined
              }
              onDoubleClick={
                activeMode === "edit"
                  ? () => onEditSong(song)
                  : isCompact
                    ? undefined
                    : () => playSong(song)
              }
              className={cn(
                selectedSongIds.includes(song.id) &&
                  "bg-primary/15 hover:bg-primary/20"
              )}
            />
          </div>
        ))}
      </ItemGroup>
    </section>
  );
}
