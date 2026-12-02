/**
 * Plugin system (framework-free core).
 *
 * A plugin is a ZIP with a `manifest.json`. `PluginManager` validates the
 * archive, stores it through the `VisualizerPluginStore` port and resolves it
 * for a host. One manager serves every kind — visualizers, lyrics providers,
 * music sources and metadata providers — so install, validate and store are
 * shared and only the host differs per kind. This module stays portable so a
 * Tauri or server binding can reuse it.
 *
 * Extension seams:
 *  - new kinds: add the id to `PluginKind` and a descriptor union member in
 *    `contracts/PluginProvider`.
 *  - new runtimes: add a descriptor in `@/core/visualizers/contracts`
 *    `VisualizerRuntime` and a host factory in `@/lib/visualizers`.
 *  - hosts live outside this module: `@/modules/plugins` for the manager instance
 *    and boot, `@/lib/visualizers` for runtime hosts.
 */
export * from "./contracts";
export {
  beginPluginOAuth,
  clearPluginOAuthTokens,
  completePluginOAuth,
  getPluginOAuthAccessToken,
  getPluginOAuthTokens,
  hasPluginOAuthTokens,
  pendingPluginOAuthId,
} from "./pluginOAuth";
export type { PluginOAuthTokens } from "./pluginOAuth";
export { pluginSettingValues } from "./pluginRequest";
export {
  getPluginManager,
  setPluginManagerProvider,
} from "./pluginManagerPort";
export type { PluginManagerPort } from "./pluginManagerPort";
export {
  getBuiltinPlugins,
  runExampleSeeder,
  setBuiltinPluginsProvider,
  setExampleSeederProvider,
} from "./builtinPluginsPort";
export type { BuiltinPlugin } from "./builtinPluginsPort";
export { expandHeaders, expandTemplate } from "./expandTemplate";
export {
  getVisualizerPluginStore,
  setVisualizerPluginStoreProvider,
} from "./pluginStore";
export type { VisualizerPluginStore } from "./pluginStore";
