import { defineModule } from "@/modules/defineModule";
import { registerBrowserVisualizerStoreProvider } from "./lib/visualizerStoreProvider";

/**
 * Plugins: the installed-plugin manager, manifest validation, the plugin
 * dialogs and the plugin host bootstrap.
 *
 * Registering the module binds the plugin store port, so the manager can be
 * constructed before any component queries it.
 *
 * @example
 * ```ts
 * registerAppModules(); // registers the plugins module
 * ```
 */
export const pluginsModule = defineModule({
  id: "plugins",
  folders: ["components", "core", "i18n", "lib"],
  register: () => {
    registerBrowserVisualizerStoreProvider();
  },
});
