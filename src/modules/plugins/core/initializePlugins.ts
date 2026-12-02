/**
 * Binds the plugin manager and loads the installed plugins at boot.
 *
 * @example
 * ```ts
 * await initializePlugins();
 * ```
 *
 * @module
 */
export { initializePlugins } from "../lib";
export type {
  InspectedPlugin,
  InstallPluginOptions,
  InstallPluginResult,
  ManifestValidationResult,
  PluginManagerOptions,
} from "../lib";
