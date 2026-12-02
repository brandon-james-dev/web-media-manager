/**
 * Plugins: the installed-plugin manager, manifest validation, the plugin
 * dialogs and the plugin host bootstrap.
 *
 * This is the module's only public API. Code outside imports
 * `@/modules/plugins` and nothing deeper. The portable contract and port
 * surface stays in `@/core/plugins`, so core lib code (sources, persistence,
 * metadata) reads plugins without depending on this module.
 *
 * @example
 * ```ts
 * import { initializePlugins, PluginManagerDialog } from "@/modules/plugins";
 * ```
 *
 * @module
 */
export * from "./core";

export { PluginThumbnail } from "./components/plugin-manager/PluginThumbnail";
export { PluginManagerDialog } from "./components/plugin-manager/PluginManagerDialog";
export type { PluginManagerDialogProps } from "./components/plugin-manager/PluginManagerDialogProps";
export { PluginSettingsDialog } from "./components/plugin-settings/PluginSettingsDialog";
export type { PluginSettingsDialogProps } from "./components/plugin-settings/PluginSettingsDialogProps";
export { OAuthCallback } from "./components/oauth-callback/OAuthCallback";
