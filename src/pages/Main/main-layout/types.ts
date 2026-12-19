import type { DragEndEvent } from "@dnd-kit/core";
import type { Dispatch, SetStateAction } from "react";
import type { Song } from "@/models";

/** The sort a page applies to its own list. */
export type MainSort = {
  selector: (item: Song) => any;
  desc: boolean;
};

/** What the layout hands every routed page through the outlet context. */
export type MainContext = {
  queryText: string;
  activeMode: "edit" | "playback" | undefined;
  selectedSourceIds: string[];
  setSelectedSourceIds: Dispatch<SetStateAction<string[]>>;
  sort?: MainSort;
  setSort: Dispatch<SetStateAction<MainSort | undefined>>;
  /**
   * Forward a track dropped on a sidebar target. The song table owns its own
   * drag context for column reordering, so a track drag inside it never
   * reaches the layout's context and has to be handed up.
   */
  onTrackDrop: (event: DragEndEvent) => void;
};
