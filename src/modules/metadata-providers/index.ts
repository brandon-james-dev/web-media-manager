/**
 * Metadata providers: online album and song lookups.
 *
 * A module because every provider is tied to an online source — MusicBrainz,
 * iTunes, or an installed plugin. The shared contracts and the lookup
 * orchestration stay in `@/core/searching/online`, so core never depends on
 * this module; only the concrete services live here.
 *
 * @example
 * ```ts
 * import { registerBuiltinMetadataProviders } from "@/modules/metadata-providers";
 * ```
 *
 * @module
 */
export {
  lookupMetadataOnline,
  type IOnlineMetadata,
  type MetadataProvider,
} from "@/core/searching/online";
export { registerBuiltinMetadataProviders } from "./lib/registerBuiltinMetadataProviders";
export { refreshPluginMetadataProviders } from "./lib/plugin/refreshPluginMetadataProviders";
export { PluginMetadataService } from "./lib/plugin/PluginMetadataService";
export { ItunesMetadataService } from "./lib/itunes";
export { MusicBrainzMetadataService } from "./lib/musicbrainz";
