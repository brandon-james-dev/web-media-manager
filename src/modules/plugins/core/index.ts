/**
 * Plugin public surface.
 *
 * The implementation lives in `lib/`; this facade is what the module barrel
 * exports, so `lib` stays beneath `core` and outside the public API. The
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
export {
  expandHeaders,
  expandTemplate,
  getBuiltinPlugins,
  getPluginManager,
  initializePlugins,
  PluginInstallError,
  PluginLoadError,
  PluginManager,
  coerceSettingsValues,
  getDefaultSettings,
  parsePluginManifestJson,
  registerBrowserVisualizerStoreProvider,
  runExampleSeeder,
  setBuiltinPluginsProvider,
  setExampleSeederProvider,
  validatePluginManifest,
  DexieVisualizerPluginStore,
} from "../lib";
export { DexiePackageFileStore } from "../lib/DexiePackageFileStore";
export type {
  BuiltinPlugin,
  InstallPluginOptions,
  InstallPluginResult,
  InspectedPlugin,
  ManifestIssue,
  ManifestIssueCode,
  ManifestIssueSeverity,
  ManifestValidationResult,
  PluginManagerOptions,
} from "../lib";
