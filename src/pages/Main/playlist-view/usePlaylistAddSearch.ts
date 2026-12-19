import { useMemo } from "react";
import type { Song } from "@/models";

/** One artist or genre the add-search matched, with how many songs it covers. */
export interface AddNameResult {
  name: string;
  trackCount: number;
}

/** One album the add-search matched, keyed by artist and album. */
export interface AddAlbumResult {
  key: string;
  album: string;
  artist?: string;
  trackCount: number;
}

export interface PlaylistAddSearch {
  /** Library songs matching the query that are not already in the playlist. */
  songs: Song[];
  artists: AddNameResult[];
  albums: AddAlbumResult[];
  genres: AddNameResult[];
  /** Every library song by an artist, so one click adds the whole group. */
  songIdsForArtist(artist: string): string[];
  /** Every library song on an album by that artist. */
  songIdsForAlbum(album: string, artist?: string): string[];
}

/**
 * The add-search behind a playlist's song picker: matching songs, plus the
 * artists, albums and genres whose name matches so a whole record can be
 * added without typing every track title. Mirrors the sync queue's
 * add-search.
 *
 * Results are capped so a one-letter query does not render the whole library.
 */
export function usePlaylistAddSearch({
  query,
  songs,
  tracks,
  hiddenSongIds,
}: {
  query: string;
  songs: readonly Song[];
  tracks: readonly Song[];
  hiddenSongIds: ReadonlySet<string>;
}): PlaylistAddSearch {
  const songs_ = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const inPlaylist = new Set(tracks.map((t) => t.id));
    return songs
      .filter(
        (song) =>
          !inPlaylist.has(song.id) &&
          !hiddenSongIds.has(song.id) &&
          [song.title, song.artist, song.album, song.albumArtist, song.genre].some(
            (f) => f?.toLowerCase().includes(q)
          )
      )
      .slice(0, 50);
  }, [query, songs, tracks, hiddenSongIds]);

  const artists = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const counts = new Map<string, number>();
    for (const song of songs) {
      const artist = song.albumArtist || song.artist;
      if (!artist || !artist.toLowerCase().includes(q)) continue;
      counts.set(artist, (counts.get(artist) ?? 0) + 1);
    }
    return [...counts.entries()]
      .map(([name, trackCount]) => ({ name, trackCount }))
      .sort((a, b) => a.name.localeCompare(b.name))
      .slice(0, 10);
  }, [query, songs]);

  const albums = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const counts = new Map<string, { artist?: string; trackCount: number }>();
    for (const song of songs) {
      if (!song.album || !song.album.toLowerCase().includes(q)) continue;
      const key = `${song.albumArtist ?? song.artist ?? ""}|${song.album}`;
      const existing = counts.get(key);
      if (existing) existing.trackCount++;
      else
        counts.set(key, {
          artist: song.albumArtist ?? song.artist,
          trackCount: 1,
        });
    }
    return [...counts.entries()]
      .map(([key, value]) => ({
        key,
        album: key.split("|")[1] ?? "",
        artist: value.artist,
        trackCount: value.trackCount,
      }))
      .sort((a, b) => a.album.localeCompare(b.album))
      .slice(0, 10);
  }, [query, songs]);

  const genres = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const counts = new Map<string, number>();
    for (const song of songs) {
      if (!song.genre || !song.genre.toLowerCase().includes(q)) continue;
      counts.set(song.genre, (counts.get(song.genre) ?? 0) + 1);
    }
    return [...counts.entries()]
      .map(([name, trackCount]) => ({ name, trackCount }))
      .sort((a, b) => a.name.localeCompare(b.name))
      .slice(0, 10);
  }, [query, songs]);

  function songIdsForArtist(artist: string): string[] {
    return songs
      .filter((song) => (song.albumArtist || song.artist) === artist)
      .map((song) => song.id);
  }

  function songIdsForAlbum(album: string, artist?: string): string[] {
    return songs
      .filter(
        (song) =>
          song.album === album &&
          (song.albumArtist ?? song.artist) === artist
      )
      .map((song) => song.id);
  }

  return {
    songs: songs_,
    artists,
    albums,
    genres,
    songIdsForArtist,
    songIdsForAlbum,
  };
}
