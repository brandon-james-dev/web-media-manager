import type { IOnlineAlbumMetadata } from "@/core/searching";
import type { Album } from "@/models";

export interface AlbumOnlineSearchPanelProps {
  album: Album;
  onSelect: (result: IOnlineAlbumMetadata, applyMetadata: boolean) => void;
}
