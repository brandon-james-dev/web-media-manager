import type { ISongArtworkStore } from "./ISongArtworkStore";

let store: ISongArtworkStore | null = null;

/**
 * Returns the registered song artwork store.
 *
 * The store is a port, not a lazy Dexie default: core's `getCoverArt` reaches
 * it, and a server binding must be able to supply its own. Registering it at
 * bootstrap is what keeps a missing binding an actionable error instead of an
 * IndexedDB failure deep inside a command.
 *
 * @example
 * ```ts
 * const rows = await getSongArtworkStore().getBySong(songId);
 * ```
 */
export function getSongArtworkStore(): ISongArtworkStore {
  if (!store) {
    throw new Error(
      "[lib/persistence] No song artwork store registered — call setSongArtworkStore() during bootstrap."
    );
  }
  return store;
}

/**
 * Registers the platform's song artwork store during bootstrap.
 *
 * @example
 * ```ts
 * setSongArtworkStore(new DexieSongArtworkStore());
 * ```
 */
export function setSongArtworkStore(next: ISongArtworkStore): void {
  store = next;
}
