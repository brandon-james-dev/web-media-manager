import type { QueryOptions } from "@/core/browsing";
import type { Song } from "@/models/Song";
import { createContext, useContext, type Dispatch, type SetStateAction } from "react";

interface SongContextValue {
  songs: Song[];
  /**
   * The same rows keyed by id. A list row needs its own song to label a drag
   * ghost, and a linear scan per row made that O(n²) per render — 33 ms at
   * 2500 songs, 117 ms at 5000.
   */
  songsById: ReadonlyMap<string, Song>;
  filteredSongs: Song[];
  filteredTotal?: number;
  query: QueryOptions<Song>;
  /** Accepts an updater so a view can change one part of the query without
   *  dropping the rest (e.g. the search filter) — see Songs/Artists. */
  setQuery: Dispatch<SetStateAction<QueryOptions<Song>>>;
  total?: number;
  page?: number;
  skip?: number;
  /** Whether hidden songs are listed; off unless the Songs page turns it on. */
  showHidden: boolean;
  setShowHidden: Dispatch<SetStateAction<boolean>>;
  /** How many songs are hidden, so a view can offer the switch back. */
  hiddenCount: number;
}

export const SongContext = createContext<SongContextValue | null>(null);

export function useSongs() {
  const ctx = useContext(SongContext);
  if (!ctx) throw new Error("useSongs must be used inside SongProvider");
  return ctx;
}
