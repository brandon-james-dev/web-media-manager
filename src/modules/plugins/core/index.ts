/**
 * Plugin public surface.
 *
 * Each public method has its own file here, so a developer browsing `core/`
 * finds every command without reading `lib/`. The implementation stays in
 * `lib/`; these files are the surface the UI and other modules may call. The
 * portable contract and port surface stays in `@/core/plugins`, so core lib
 * code (sources, persistence, metadata) reads plugins without depending on
 * this module.
 *
 * @example
 * ```ts
 * import { initializePlugins, getPluginManager } from "@/modules/plugins";
 * ```
 *
 * @module
 */
export { DexiePackageFileStore } from "./DexiePackageFileStore";
export { getBuiltinPlugins } from "./getBuiltinPlugins";
export type { BuiltinPlugin } from "./getBuiltinPlugins";
export { getPluginManager } from "./getPluginManager";
export { initializePlugins } from "./initializePlugins";
export type {
  InspectedPlugin,
  InstallPluginOptions,
  InstallPluginResult,
  PluginManagerOptions,
} from "../lib/PluginManager";
export type { ManifestValidationResult } from "../lib/manifest/validateManifest";
