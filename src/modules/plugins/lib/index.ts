export { expandHeaders, expandTemplate } from "@/core/plugins/expandTemplate";
export { getPluginManager } from "./getPluginManager";
export {
  getBuiltinPlugins,
  runExampleSeeder,
  setBuiltinPluginsProvider,
  setExampleSeederProvider,
} from "./builtinPlugins";
export { initializePlugins } from "./initializePlugins";
export { registerBrowserVisualizerStoreProvider } from "./visualizerStoreProvider";
export { DexieVisualizerPluginStore } from "./DexieVisualizerPluginStore";
export {
  PluginManager,
  PluginInstallError,
  PluginLoadError,
} from "./PluginManager";
export type {
  BuiltinPlugin,
  InstallPluginOptions,
  InstallPluginResult,
  InspectedPlugin,
  PluginManagerOptions,
} from "./PluginManager";
export { coerceSettingsValues, getDefaultSettings } from "./manifest/settings";
export {
  parsePluginManifestJson,
  validatePluginManifest,
} from "./manifest/validateManifest";
export type {
  ManifestIssue,
  ManifestIssueCode,
  ManifestIssueSeverity,
  ManifestValidationResult,
} from "./manifest/validateManifest";
