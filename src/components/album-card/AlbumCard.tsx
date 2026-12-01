import { Card, CardContent } from "@/components/ui/card";
import type { Album } from "@/models";
import { AlbumArtImage } from "../album-art-image";
import { ThumbnailSize } from "@/core/media";
import { SongContextMenu } from "../song-context-menu";
import { albumOfflineBatchId } from "@/modules/offline";
import { AlbumOfflineRing } from "./AlbumOfflineRing";

export function AlbumCard({
  album,
  onClick,
  onDoubleClick,
  className,
}: {
  album: Album;
  onClick?: (album: Album) => void;
  onDoubleClick?: (album: Album) => void;
  className?: string;
}) {
  const handleClick = (e: React.MouseEvent<HTMLDivElement, MouseEvent>) => {
    if (e.detail === 1) {
      onClick?.(album);
    } else if (e.detail === 2) {
      onDoubleClick?.(album);
    }
  };

  return (
    <SongContextMenu songs={album.songs}>
      <Card
        className={
          className ??
          "aspect-square p-0 relative border hover:border-accent/50"
        }
        onClick={handleClick}
      >
        <div className="absolute top-0 left-0 h-full w-full hover:bg-accent/15 transition duration-100"></div>
        <AlbumOfflineRing batchId={albumOfflineBatchId(album)} />
        <CardContent className="flex flex-col items-center justify-center p-0 h-full">
          <AlbumArtImage
            songId={album.pictureSongId}
            thumbSize={ThumbnailSize.thumb512}
            fallback={
              <div
                className="
                  w-full h-full
                  rounded-md
                  flex flex-col items-center justify-center
                  px-4
                  text-center
                  text-muted-foreground
                "
              >
                <div className="font-medium text-sm truncate">
                  {album.title}
                </div>
                <div className="text-xs text-muted-foreground truncate">
                  {album.artist}
                </div>
              </div>
            }
          />
        </CardContent>
      </Card>
    </SongContextMenu>
  );
}
