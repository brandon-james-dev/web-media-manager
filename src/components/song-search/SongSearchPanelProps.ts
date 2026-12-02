import type { ReactNode } from "react";
import type { Song } from "@/models";

/** An artist a search matched, offered as a group action. */
export interface SongSearchArtist {
  name: string;
  trackCount: number;
}

/** An album a search matched, offered as a group action. */
export interface SongSearchAlbum {
  key: string;
  album: string;
  artist?: string;
  trackCount: number;
}

/** A genre a search matched, offered as a group action. */
export interface SongSearchGenre {
  name: string;
  trackCount: number;
}

export interface SongSearchPanelProps {
  /** Current query text. */
  query: string;
  onQueryChange: (query: string) => void;
  /** Heading of the results panel, e.g. "Add to playlist". */
  title: string;
  /** Accessible name of the input. */
  ariaLabel: string;
  placeholder?: string;
  /** Songs matching the query, already filtered and capped by the caller. */
  songs: Song[];
  /** Artists matching the query, as group actions. */
  artists: SongSearchArtist[];
  /** Albums matching the query, as group actions. */
  albums: SongSearchAlbum[];
  /** Genres matching the query, as group actions. */
  genres?: SongSearchGenre[];
  onAddSong: (song: Song) => void;
  onAddArtist: (artist: SongSearchArtist) => void;
  onAddAlbum: (album: SongSearchAlbum) => void;
  onAddGenre?: (genre: SongSearchGenre) => void;
  /** Badges shown before a song's add button, e.g. "On device". */
  renderSongBadges?: (song: Song) => ReactNode;
  /** Extra controls shown before a song's add button, e.g. a download toggle. */
  renderSongActions?: (song: Song) => ReactNode;
  /** Whether a song's add button is disabled. */
  isSongAddDisabled?: (song: Song) => boolean;
  /** Title for a song's add button, e.g. why it is disabled. */
  songAddTitle?: (song: Song) => string;
  /** Whether a group's add button is disabled. */
  isGroupAddDisabled?: (group: { name: string }) => boolean;
  className?: string;
}
