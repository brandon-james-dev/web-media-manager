import type { ThumbnailSize } from "@/core/media";
import type { ArtworkType } from "@/core/contracts";

export interface AlbumArtImageProps {
  songId?: string;
  artworkType?: ArtworkType;
  thumbSize?: ThumbnailSize;
  fallback?: React.ReactNode;
  className?: string;
}
