/**
 * Offline audio public surface.
 *
 * The implementation lives in `lib/`; this facade lists only what the UI and
 * other modules may call, so `lib` stays beneath `core` and outside the public
 * API.
 *
 * @example
 * ```ts
 * import { cacheSongsOffline } from "@/modules/offline";
 * ```
 *
 * @module
 */
export {
  albumOfflineBatchId,
  cacheSongsOffline,
  removeSongOffline,
  resolveSongBytesWithCache,
  resolveThroughSource,
  type CacheSongsResult,
  type SongBytesResolver,
} from "../lib/songOffline";
export {
  clearOfflineBatch,
  getOfflineDownloadSnapshot,
  onOfflineDownloadsChanged,
  type OfflineDownloadBatch,
} from "../lib/offlineDownloads";
