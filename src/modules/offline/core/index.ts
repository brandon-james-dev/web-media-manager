/**
 * Offline audio public surface.
 *
 * The implementation lives in `lib/`; this facade is what the module barrel
 * exports, so `lib` stays beneath `core` and outside the public API.
 *
 * @example
 * ```ts
 * import { cacheSongsOffline } from "@/modules/offline";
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
} from "../lib/offlineAudioStore";
export {
  albumOfflineBatchId,
  cacheSongOffline,
  cacheSongsOffline,
  removeSongOffline,
  resolveSongBytesWithCache,
  resolveThroughSource,
  type CacheSongsResult,
  type SongBytesResolver,
} from "../lib/songOffline";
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
} from "../lib/offlineDownloads";
export {
  runOfflineDownloadJob,
  type OfflineDownloadJobResult,
} from "../lib/offlineDownloadJob";
