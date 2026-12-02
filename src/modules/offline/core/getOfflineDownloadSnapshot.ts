/**
 * The current download batches, shaped for `useSyncExternalStore`.
 *
 * @example
 * ```ts
 * const batches = getOfflineDownloadSnapshot();
 * ```
 *
 * @module
 */
export { getOfflineDownloadSnapshot } from "../lib/offlineDownloads";
export type { OfflineDownloadBatch } from "../lib/offlineDownloads";
