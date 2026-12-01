import type { PluginManager } from "./PluginManager";

/**
 * Port the core plugin functions depend on to reach the installed-plugin
 * manager.
 *
 * The manager itself lives in core, but constructing it needs a platform store
 * and the builtin plugin list, which only the host knows. The host registers a
 * factory during bootstrap; core then reads plugins without importing the
 * host's wiring.
 */
let pluginManagerProvider: (() => PluginManager) | null = null;

/** Register the platform's plugin-manager factory during bootstrap. */
export function setPluginManagerProvider(
  provider: () => PluginManager
): void {
  pluginManagerProvider = provider;
}

/** Access the installed-plugin manager through the portable port. */
export function getPluginManager(): PluginManager {
  if (!pluginManagerProvider) {
    throw new Error(
      "[core/ports/pluginManager] No plugin manager provider registered — " +
        "call setPluginManagerProvider() during bootstrap."
    );
  }
  return pluginManagerProvider();
}
