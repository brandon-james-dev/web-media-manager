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
export {
  clearOfflineAudio,
  deleteOfflineAudio,
  deleteOfflineAudioForSource,
  getOfflineAudio,
  getOfflineAudioBytes,
  getOfflineAudioTotalSize,
  hasOfflineAudio,
  listOfflineSongIds,
  onOfflineAudioChanged,
  putOfflineAudio,
  sumOfflineSizes,
  type OfflineAudioRecord,
} from "./lib/offlineAudioStore";
export {
  albumOfflineBatchId,
  cacheSongOffline,
  cacheSongsOffline,
  removeSongOffline,
  resolveSongBytesWithCache,
  resolveThroughSource,
  type CacheSongsResult,
  type SongBytesResolver,
} from "./lib/songOffline";
export {
  advanceOfflineBatch,
  clearOfflineBatch,
  completeOfflineBatch,
  getOfflineDownloadSnapshot,
  isSongDownloading,
  onOfflineDownloadsChanged,
  resetOfflineBatches,
  startOfflineBatch,
  type OfflineDownloadBatch,
} from "./lib/offlineDownloads";
export {
  runOfflineDownloadJob,
  type OfflineDownloadJobResult,
} from "./lib/offlineDownloadJob";

export { OfflineCell } from "./components/OfflineCell";
export { OfflineDownloadButton } from "./components/OfflineDownloadButton";

export { useOfflineSongs } from "./hooks/useOfflineSongs";
export { useOfflineDownload } from "./hooks/useOfflineDownload";
