import type { IOnlineMetadata } from "@/core/searching";
import type { Song } from "@/models";

export type OnlineSearchPanelProps = {
  song: Song;
  onSelect: (result: IOnlineMetadata) => void;
};
