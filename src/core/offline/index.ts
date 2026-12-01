/**
 * Offline song availability: the shared snapshot of song ids whose audio is
 * available on this device, and the synchronous predicate over it.
 *
 * This stays in core because a sort selector reads it per comparison
 * (`core/browsing/songSelectors.ts`), and core must not depend on a module.
 * The offline cache, the download job and the offline UI live in
 * `@/modules/offline`.
 *
 * @example
 * ```ts
 * isSongOffline(song.id); // true
 * ```
 *
 * @module
 */
export {
  getOfflineSongIdsSnapshot,
  isAlwaysOfflineKind,
  isSongOffline,
  onOfflineSongIdsChanged,
  reloadOfflineSongIds,
  resetOfflineSongIds,
  setOfflineSongIdSource,
} from "./offlineSongIds";
