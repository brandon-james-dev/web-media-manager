/**
 * Metadata provider public surface.
 *
 * Each public method has its own file here, so a developer browsing `core/`
 * finds every command without reading `lib/`. The concrete services stay in
 * `lib/`; these files are the surface the UI and other modules may call.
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
