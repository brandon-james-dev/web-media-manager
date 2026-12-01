/**
 * Offline audio: the IndexedDB audio cache, the download job and the
 * per-song offline predicates.
 *
 * Client surface — a server has no offline cache. The functions are still
 * transport-neutral, so a native app binding can supply its own storage.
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
} from "@/lib/offline";
export type { OfflineAudioRecord } from "@/lib/offline";
export {
  albumOfflineBatchId,
  cacheSongOffline,
  cacheSongsOffline,
  removeSongOffline,
  resolveSongBytesWithCache,
  resolveThroughSource,
} from "@/lib/offline";
export type { CacheSongsResult, SongBytesResolver } from "@/lib/offline";
export {
  advanceOfflineBatch,
  clearOfflineBatch,
  completeOfflineBatch,
  getOfflineDownloadSnapshot,
  isSongDownloading,
  onOfflineDownloadsChanged,
  resetOfflineBatches,
  startOfflineBatch,
} from "@/lib/offline";
export type { OfflineDownloadBatch } from "@/lib/offline";
export {
  getOfflineSongIdsSnapshot,
  isAlwaysOfflineKind,
  isSongOffline,
  onOfflineSongIdsChanged,
  reloadOfflineSongIds,
  resetOfflineSongIds,
} from "@/lib/offline";
export {
  runOfflineDownloadJob,
} from "@/lib/offline";
export type { OfflineDownloadJobResult } from "@/lib/offline";
