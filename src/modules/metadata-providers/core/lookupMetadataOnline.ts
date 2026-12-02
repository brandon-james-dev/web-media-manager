/**
 * Looks a track up across the registered online metadata providers.
 *
 * @example
 * ```ts
 * const match = await lookupMetadataOnline({ title, artist });
 * ```
 *
 * @module
 */
export {
  lookupMetadataOnline,
  type IOnlineMetadata,
  type MetadataProvider,
} from "@/core/searching/online";
