/**
 * Offline audio public surface.
 *
 * Each public method has its own file here, so a developer browsing `core/`
 * finds every command without reading `lib/`. The implementation stays in
 * `lib/`; these files are the surface the UI and other modules may call.
 *
 * @example
 * ```ts
 * import { cacheSongsOffline } from "@/modules/offline";
 * ```
 *
 * @module
 */
export { albumOfflineBatchId } from "./albumOfflineBatchId";
export { cacheSongsOffline } from "./cacheSongsOffline";
export type { CacheSongsResult } from "./cacheSongsOffline";
export { clearOfflineBatch } from "./clearOfflineBatch";
export { getOfflineDownloadSnapshot } from "./getOfflineDownloadSnapshot";
export type { OfflineDownloadBatch } from "./getOfflineDownloadSnapshot";
export { onOfflineDownloadsChanged } from "./onOfflineDownloadsChanged";
export { removeSongOffline } from "./removeSongOffline";
export { resolveSongBytesWithCache } from "./resolveSongBytesWithCache";
export type { SongBytesResolver } from "./resolveSongBytesWithCache";
export { resolveThroughSource } from "./resolveThroughSource";
