/**
 * Metadata provider public surface.
 *
 * The concrete services live in `lib/`; this facade lists only what the UI and
 * other modules may call, so `lib` stays beneath `core` and outside the public
 * API.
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
export { registerBuiltinMetadataProviders } from "../lib/registerBuiltinMetadataProviders";
export { refreshPluginMetadataProviders } from "../lib/plugin/refreshPluginMetadataProviders";
