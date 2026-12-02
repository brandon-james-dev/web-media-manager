/**
 * Offline audio: the IndexedDB audio cache, the download job and the per-song
 * offline predicates.
 *
 * Client surface — a server has no offline cache. The functions are still
 * transport-neutral, so a native app binding can supply its own storage.
 *
 * This is the module's only public API. Code outside imports
 * `@/modules/offline` and nothing deeper.
 *
 * @example
 * ```ts
 * await cacheSongsOffline(songs);
 * isSongOffline(song); // true
 * ```
 *
 * @module
 */
export * from "./core";

export { OfflineCell } from "./components/OfflineCell";
export { OfflineDownloadButton } from "./components/OfflineDownloadButton";

export { useOfflineSongs } from "./hooks/useOfflineSongs";
export { useOfflineDownload } from "./hooks/useOfflineDownload";
