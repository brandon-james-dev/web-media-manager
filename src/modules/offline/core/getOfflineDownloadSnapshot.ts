/**
 * The current download batches, as one stable snapshot for `useSyncExternalStore`.
 *
 * @example
 * ```ts
 * const batches = getOfflineDownloadSnapshot();
 * ```
 *
 * @module
 */
export { getOfflineDownloadSnapshot } from "./offlineDownloads";
export type { OfflineDownloadBatch } from "./offlineDownloads";
