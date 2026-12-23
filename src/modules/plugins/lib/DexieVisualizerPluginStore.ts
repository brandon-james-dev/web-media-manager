import type {
  PackageFileRecord,
  PackageFileStore,
} from "@/core/ports/packageFiles";
import { getRecordStoreProvider } from "@/core/ports";
import type { VisualizerPluginStore } from "@/core/plugins/pluginStore";
import type {
  InstalledPlugin,
  PluginSettingsRecord,
} from "@/core/plugins/contracts";
import { DexiePackageFileStore } from "@/modules/plugins/core/DexiePackageFileStore";

/**
 * Plugin store over the record-store port: one row per plugin, one row per
 * file (raw bytes), one row per plugin's settings. File bytes live in the
 * record table so an installed plugin survives reloads without touching the
 * filesystem or the network.
 */
export class DexieVisualizerPluginStore implements VisualizerPluginStore {
  private readonly plugins = () =>
    getRecordStoreProvider().store<InstalledPlugin>("plugins");
  private readonly settings = () =>
    getRecordStoreProvider().store<PluginSettingsRecord>("pluginSettings");

  readonly files: PackageFileStore = new DexiePackageFileStore(
    getRecordStoreProvider().store<PackageFileRecord, number>("pluginFiles")
  );

  async listPlugins(): Promise<InstalledPlugin[]> {
    return this.plugins().getAll();
  }

  async getPlugin(id: string): Promise<InstalledPlugin | undefined> {
    return this.plugins().get(id);
  }

  async putPlugin(plugin: InstalledPlugin): Promise<void> {
    await this.plugins().put(plugin);
  }

  async deletePlugin(id: string): Promise<void> {
    const provider = getRecordStoreProvider();
    await provider.transaction(
      ["plugins", "pluginFiles", "pluginSettings"],
      async () => {
        await provider
          .store<PackageFileRecord, number>("pluginFiles")
          .deleteByIndex("ownerId", id);
        await this.settings().delete(id);
        await this.plugins().delete(id);
      }
    );
  }

  async getSettings(
    pluginId: string
  ): Promise<PluginSettingsRecord | undefined> {
    return this.settings().get(pluginId);
  }

  async putSettings(settings: PluginSettingsRecord): Promise<void> {
    await this.settings().put(settings);
  }

  async deleteSettings(pluginId: string): Promise<void> {
    await this.settings().delete(pluginId);
  }
}
