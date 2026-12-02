import { getPlaylistStore } from "@/core/ports";
import type { Playlist } from "@/models";
import { useStoreList, type StoreListOptions } from "./useStoreList";

/** Favorites first, then alphabetical — the order the playlists page uses. */
export function favoritesThenName(a: Playlist, b: Playlist): number {
  return (
    Number(Boolean(b.isFavorites)) - Number(Boolean(a.isFavorites)) ||
    a.name.localeCompare(b.name)
  );
}

/** Name order, for surfaces that do not promote the favorites playlist. */
export function byName(a: Playlist, b: Playlist): number {
  return a.name.localeCompare(b.name);
}

/**
 * A live playlist list from the playlist store.
 *
 * Every surface that lists playlists used to repeat the same
 * load-subscribe-sort effect; this is that effect in one place. Pass
 * `reloadOn: ["wmm.playlists.imported"]` where a bulk import must refresh the
 * list — the import writes from a worker, so this thread's store listeners
 * never see it.
 *
 * @example
 * ```ts
 * const playlists = usePlaylistList({
 *   sort: favoritesThenName,
 *   reloadOn: ["wmm.playlists.imported"],
 * });
 * ```
 */
export function usePlaylistList(
  options: StoreListOptions<Playlist> = {}
): Playlist[] {
  return useStoreList(getPlaylistStore, options);
}
