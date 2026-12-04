/**
 * Offline audio public surface.
 *
 * Each public method has its own file here holding the implementation, so a
 * developer browsing `core/` reads the code without opening `lib/`. `lib/`
 * keeps only the platform bindings these methods call: the Dexie audio store
 * and the worker job body.
 *
 * @example
 * ```ts
 * import { cacheSongsOffline } from "@/modules/offline";
 * ```
 *
 * @module
 */
export { albumOfflineBatchId } from "./albumOfflineBatchId";
export { cacheSongOffline } from "./cacheSongOffline";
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
export { resolveCachedSongBytes } from "./resolveCachedSongBytes";
