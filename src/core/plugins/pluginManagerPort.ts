import type { InstalledPlugin } from "./contracts/InstalledPlugin";
import type { PluginSettingsValues } from "./contracts/PluginManifest";

/**
 * The slice of the installed-plugin manager that core depends on.
 *
 * The manager itself lives in `@/modules/plugins`; core only reads the
 * installed set, so the port stays narrow and the module's `PluginManager`
 * satisfies it structurally. Constructing the manager needs a platform store
 * and the builtin plugin list, which only the host knows, so the host registers
 * a factory during bootstrap.
 */
export interface PluginManagerPort {
  /** Every installed plugin, builtins included. */
  list(): Promise<InstalledPlugin[]>;
  /** One installed plugin by id, or `undefined` when it is not installed. */
  get(id: string): Promise<InstalledPlugin | undefined>;
  /** The plugin's resolved settings values, defaults filled in. */
  getSettings(id: string): Promise<PluginSettingsValues>;
}

let pluginManagerProvider: (() => PluginManagerPort) | null = null;

/** Register the platform's plugin-manager factory during bootstrap. */
export function setPluginManagerProvider(
  provider: () => PluginManagerPort
): void {
  pluginManagerProvider = provider;
}

/** Access the installed-plugin manager through the portable port. */
export function getPluginManager(): PluginManagerPort {
  if (!pluginManagerProvider) {
    throw new Error(
      "[core/ports/pluginManager] No plugin manager provider registered — " +
        "call setPluginManagerProvider() during bootstrap."
    );
  }
  return pluginManagerProvider();
}
