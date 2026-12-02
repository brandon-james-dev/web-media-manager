/**
 * Metadata provider public surface.
 *
 * Each public method has its own file here holding the implementation, so a
 * developer browsing `core/` reads the code without opening `lib/`. `lib/`
 * keeps the concrete provider services these methods register.
 *
 * @example
 * ```ts
 * import { registerBuiltinMetadataProviders } from "@/modules/metadata-providers";
 * ```
 *
 * @module
 */
export { lookupMetadataOnline } from "./lookupMetadataOnline";
export type {
  IOnlineMetadata,
  MetadataProvider,
} from "./lookupMetadataOnline";
export { refreshPluginMetadataProviders } from "./refreshPluginMetadataProviders";
export { registerBuiltinMetadataProviders } from "./registerBuiltinMetadataProviders";
