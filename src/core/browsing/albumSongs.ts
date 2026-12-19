import { getStore } from "@/core/system";
import { songToChild } from "@/core/contracts";
import type { Child } from "@/core/contracts";
import { normalizeText } from "@/kernel";
import { selectors } from "./songSelectors";
import type { Song } from "@/models";
import type { QueryOptions } from "@/kernel";

/**
 * Domain: Browsing.
 * Open Subsonic equivalent: getAlbum() — songs of a single album.
 * (The sibling file `song.ts` handles single-song lookup ≈ getSong().)
 */
export async function getSongsByGenre(genre: string): Promise<Child[]> {
  const store = getStore();
  const key = normalizeText(genre);
  const { data } = await store.filter({
    filter: (s) => selectors.genre(s) === key,
  });
  return data.map(songToChild);
}

/**
 * Domain: Browsing.
 * Open Subsonic equivalent: getAlbum(s) — the album's songs.
 */
export async function getAlbumSongs(albumName: string): Promise<Child[]> {
  const store = getStore();
  const key = normalizeText(albumName);
  const { data } = await store.filter({
    filter: (s) => selectors.album(s) === key,
    sort: { selector: selectors.title, desc: false },
  } satisfies QueryOptions<Song>);
  return data.map(songToChild);
}
