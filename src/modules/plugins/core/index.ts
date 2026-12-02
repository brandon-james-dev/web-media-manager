/**
 * Plugin public surface.
 *
 * The implementation lives in `lib/`; this facade lists only what the UI and
 * other modules may call, so `lib` stays beneath `core` and outside the public
 * API. The portable contract and port surface stays in `@/core/plugins`, so
 * core lib code (sources, persistence, metadata) reads plugins without
 * depending on this module.
 *
 * @example
 * ```ts
 * import { initializePlugins, getPluginManager } from "@/modules/plugins";
 * ```
 *
 * @module
 */
export {
  getBuiltinPlugins,
  getPluginManager,
  initializePlugins,
} from "../lib";
export { DexiePackageFileStore } from "../lib/DexiePackageFileStore";
export type {
  BuiltinPlugin,
  InspectedPlugin,
  InstallPluginOptions,
  InstallPluginResult,
  ManifestValidationResult,
  PluginManagerOptions,
} from "../lib";
