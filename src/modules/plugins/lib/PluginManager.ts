import type { PackageFileRecord } from "@/core/ports/packageFiles";
import type { VisualizerPluginStore } from "@/core/plugins/pluginStore";
import {
  PLUGIN_MANIFEST_FILE,
  type InstalledPlugin,
  type LoadedVisualizerPlugin,
  type PluginKind,
  type PluginSettingsValues,
  type VisualizerPluginManifest,
} from "@/core/plugins/contracts";
import type { VisualizerPluginModule } from "@/core/plugins/contracts/VisualizerPlugin";
import { coerceSettingsValues, getDefaultSettings } from "./manifest/settings";
import {
  parsePluginManifestJson,
  type ManifestIssue,
} from "./manifest/validateManifest";
import {
  PackageArchiveError,
  mimeTypeOf,
  readZipArchive,
  type PackageArchiveEntry,
} from "@/lib/packages";

/**
 * PluginManager — install, validate, store, list, remove and load visualizer
 * plugins.
 *
 * The manager is framework-free and storage-agnostic: it reads a ZIP, validates
 * the manifest against the archive, and writes through the
 * `VisualizerPluginStore` port. React components reach it through TanStack
 * Query hooks; runtime hosts receive the `LoadedVisualizerPlugin` it returns.
 */
export interface PluginManagerOptions {
  store: VisualizerPluginStore;
  /** Injectable clock, so install timestamps are testable. */
  now?: () => number;
  maxPluginBytes?: number;
  /**
   * Visualizers compiled into the app. They are listed and loaded like an
   * installed plugin but live in no table, so they cannot be removed and
   * survive a database clear.
   */
  builtins?: readonly BuiltinPlugin[];
}

/** A visualizer that ships with the app rather than as a ZIP. */
export interface BuiltinPlugin {
  manifest: VisualizerPluginManifest;
  /** Already-imported entry module; a built-in needs no blob or transpile. */
  module?: VisualizerPluginModule;
  thumbnail?: { bytes: Uint8Array; mimeType: string };
  /** Bundled asset URL, fetched on demand instead of held in memory. */
  thumbnailUrl?: string;
}

export interface InspectedPlugin {
  manifest: VisualizerPluginManifest;
  issues: ManifestIssue[];
  entries: PackageArchiveEntry[];
  sizeBytes: number;
}

export interface InstallPluginOptions {
  /** Overwrite an already-installed plugin with the same id. */
  replace?: boolean;
  /**
   * Reject a manifest whose kind differs from this one.
   *
   * The manager dialog is opened for one kind, so installing a lyrics plugin
   * from the visualizer window would store a plugin the window cannot show.
   * Checked before anything is written.
   */
  expectKind?: PluginKind;
}

export interface InstallPluginResult {
  plugin: InstalledPlugin;
  replaced: boolean;
  issues: ManifestIssue[];
}

/** A failed install/load, carrying the issues the UI should display. */
export class PluginInstallError extends Error {
  readonly issues: ManifestIssue[];

  constructor(issues: ManifestIssue[]) {
    const errors = issues.filter((issue) => issue.severity === "error");
    super(
      errors.length
        ? errors.map((issue) => issue.message).join(" ")
        : "The plugin could not be installed."
    );
    this.name = "PluginInstallError";
    this.issues = issues;
  }
}

export class PluginLoadError extends Error {
  readonly pluginId: string;

  constructor(pluginId: string, message: string) {
    super(message);
    this.name = "PluginLoadError";
    this.pluginId = pluginId;
  }
}

function decodeText(bytes: Uint8Array): string {
  return new TextDecoder().decode(bytes);
}

async function toBytes(
  input: Blob | ArrayBuffer | Uint8Array
): Promise<ArrayBuffer | Uint8Array> {
  if (input instanceof Blob) {
    return input.arrayBuffer();
  }
  return input;
}

export class PluginManager {
  private readonly store: VisualizerPluginStore;
  private readonly now: () => number;
  private readonly maxPluginBytes: number | undefined;
  private readonly builtins: ReadonlyMap<string, BuiltinPlugin>;

  constructor(options: PluginManagerOptions) {
    this.store = options.store;
    this.now = options.now ?? (() => Date.now());
    this.maxPluginBytes = options.maxPluginBytes;
    this.builtins = new Map(
      (options.builtins ?? []).map((builtin) => [builtin.manifest.id, builtin])
    );
  }

  /** The built-in row for an id, shaped like a stored plugin. */
  private builtinRow(builtin: BuiltinPlugin): InstalledPlugin {
    const { manifest } = builtin;
    return {
      id: manifest.id,
      name: manifest.name,
      version: manifest.version,
      ...(manifest.runtime ? { runtime: manifest.runtime } : {}),
      kind: manifest.kind ?? "visualizer",
      ...(manifest.author ? { author: manifest.author } : {}),
      ...(manifest.description ? { description: manifest.description } : {}),
      ...(manifest.entry ? { entryPath: manifest.entry } : {}),
      manifest,
      // A built-in has no install time; zero marks it as shipped, not added.
      installedAt: 0,
      updatedAt: 0,
      fileCount: 0,
      sizeBytes: 0,
      builtin: true,
    };
  }

  /**
   * Read and validate a ZIP without writing anything. Used by install and by
   * the manager dialog's "details" preview.
   */
  async inspectZip(
    input: Blob | ArrayBuffer | Uint8Array
  ): Promise<InspectedPlugin> {
    let entries: PackageArchiveEntry[];
    try {
      const limits =
        this.maxPluginBytes !== undefined
          ? { maxTotalBytes: this.maxPluginBytes }
          : undefined;
      entries = readZipArchive(await toBytes(input), limits);
    } catch (error) {
      if (error instanceof PackageArchiveError) {
        throw new PluginInstallError([
          {
            code: "archive-invalid",
            severity: "error",
            message: error.message,
          },
        ]);
      }
      throw error;
    }

    const manifestEntry = entries.find(
      (entry) => entry.path === PLUGIN_MANIFEST_FILE
    );
    if (!manifestEntry) {
      throw new PluginInstallError([
        {
          code: "manifest-missing",
          severity: "error",
          field: PLUGIN_MANIFEST_FILE,
          message: `The archive has no ${PLUGIN_MANIFEST_FILE} at its root.`,
        },
      ]);
    }

    const result = parsePluginManifestJson(
      decodeText(manifestEntry.bytes),
      entries.map((entry) => entry.path)
    );

    if (!result.valid || !result.manifest) {
      throw new PluginInstallError(result.issues);
    }

    return {
      manifest: result.manifest,
      issues: result.issues,
      entries,
      sizeBytes: entries.reduce((total, entry) => total + entry.size, 0),
    };
  }

  async installFromZip(
    input: Blob | ArrayBuffer | Uint8Array,
    options: InstallPluginOptions = {}
  ): Promise<InstallPluginResult> {
    const inspected = await this.inspectZip(input);
    const pluginKind = inspected.manifest.kind ?? "visualizer";

    if (options.expectKind !== undefined && pluginKind !== options.expectKind) {
      throw new PluginInstallError([
        {
          code: "kind-mismatch",
          severity: "error",
          field: "kind",
          message: `"${inspected.manifest.name}" is a ${pluginKind} plugin, but this window installs ${options.expectKind} plugins.`,
        },
      ]);
    }

    const existing = await this.store.getPlugin(inspected.manifest.id);

    if (existing && !options.replace) {
      throw new PluginInstallError([
        {
          code: "already-installed",
          severity: "error",
          field: "id",
          message: `"${inspected.manifest.name}" is already installed. Remove it first, or install it as an update.`,
        },
      ]);
    }

    const timestamp = this.now();
    const plugin: InstalledPlugin = {
      id: inspected.manifest.id,
      name: inspected.manifest.name,
      version: inspected.manifest.version,
      ...(inspected.manifest.runtime
        ? { runtime: inspected.manifest.runtime }
        : {}),
      kind: pluginKind,
      ...(inspected.manifest.author
        ? { author: inspected.manifest.author }
        : {}),
      ...(inspected.manifest.description
        ? { description: inspected.manifest.description }
        : {}),
      ...(inspected.manifest.entry
        ? { entryPath: inspected.manifest.entry }
        : {}),
      ...(inspected.manifest.thumbnail
        ? { thumbnailPath: inspected.manifest.thumbnail }
        : {}),
      manifest: inspected.manifest,
      installedAt: existing?.installedAt ?? timestamp,
      updatedAt: timestamp,
      fileCount: inspected.entries.length,
      sizeBytes: inspected.sizeBytes,
    };

    const files: PackageFileRecord[] = inspected.entries.map((entry) => ({
      ownerId: plugin.id,
      path: entry.path,
      bytes: entry.bytes,
      size: entry.size,
      mimeType: mimeTypeOf(entry.path),
    }));

    // Replace is delete-then-write: a plugin's file set can shrink between
    // versions, and stale files must not survive an update.
    await this.store.files.deleteFiles(plugin.id);
    await this.store.putPlugin(plugin);
    await this.store.files.putFiles(files);

    // Keep the user's settings across an update; seed defaults on first install.
    const storedSettings = await this.store.getSettings(plugin.id);
    if (!storedSettings) {
      await this.store.putSettings({
        pluginId: plugin.id,
        values: getDefaultSettings(plugin.manifest.settings),
        updatedAt: timestamp,
      });
    }

    return {
      plugin,
      replaced: existing !== undefined,
      issues: inspected.issues,
    };
  }

  /** Installed plugins only. The manager dialog lists these. */
  async list(): Promise<InstalledPlugin[]> {
    const plugins = await this.store.listPlugins();
    return plugins.sort((a, b) => a.name.localeCompare(b.name));
  }

  /**
   * Installed plugins plus the built-ins.
   *
   * The visualizer selector and the settings dialog read this: a built-in is
   * selectable and configurable, but it is not an install, so the plugin
   * manager does not list it.
   */
  async listAll(): Promise<InstalledPlugin[]> {
    const stored = await this.store.listPlugins();
    // A built-in wins over a stored row with the same id, so an old ZIP
    // install of a now-bundled visualizer cannot shadow the bundled one.
    const merged = new Map(stored.map((plugin) => [plugin.id, plugin]));
    for (const builtin of this.builtins.values()) {
      merged.set(builtin.manifest.id, this.builtinRow(builtin));
    }
    return [...merged.values()].sort((a, b) => a.name.localeCompare(b.name));
  }

  async get(id: string): Promise<InstalledPlugin | undefined> {
    const builtin = this.builtins.get(id);
    if (builtin) return this.builtinRow(builtin);
    return this.store.getPlugin(id);
  }

  async remove(id: string): Promise<void> {
    if (this.builtins.has(id)) {
      throw new PluginLoadError(
        id,
        `"${this.builtins.get(id)?.manifest.name}" is built in and cannot be removed.`
      );
    }
    await this.store.deletePlugin(id);
  }

  /** The stored row for an id, ignoring built-ins. Used by migrations. */
  async getStored(id: string): Promise<InstalledPlugin | undefined> {
    return this.store.getPlugin(id);
  }

  /** Delete a stored row even when a built-in shares its id. */
  async removeStored(id: string): Promise<void> {
    await this.store.deletePlugin(id);
  }

  /** Resolve a plugin's manifest, files and entry source for a runtime host. */
  async load(id: string): Promise<LoadedVisualizerPlugin> {
    const builtin = this.builtins.get(id);
    if (builtin) {
      return {
        plugin: this.builtinRow(builtin),
        files: new Map(),
        entrySource: "",
        ...(builtin.module ? { module: builtin.module } : {}),
      };
    }

    const plugin = await this.store.getPlugin(id);
    if (!plugin) {
      throw new PluginLoadError(id, `Plugin "${id}" is not installed.`);
    }

    const records = await this.store.files.listFiles(id);
    const files = new Map(records.map((record) => [record.path, record.bytes]));
    if (!plugin.entryPath) {
      throw new PluginLoadError(
        id,
        `Plugin "${plugin.name}" is declarative and has no entry file to load.`
      );
    }

    const entryBytes = files.get(plugin.entryPath);
    if (!entryBytes) {
      throw new PluginLoadError(
        id,
        `Plugin "${plugin.name}" is missing its entry file "${plugin.entryPath}".`
      );
    }

    const vertexBytes = plugin.manifest.vertex
      ? files.get(plugin.manifest.vertex)
      : undefined;

    return {
      plugin,
      files,
      entrySource: decodeText(entryBytes),
      ...(vertexBytes ? { vertexSource: decodeText(vertexBytes) } : {}),
    };
  }

  /** The plugin's thumbnail as a Blob, or undefined when it has none. */
  async getThumbnail(id: string): Promise<Blob | undefined> {
    const builtin = this.builtins.get(id);
    if (builtin) {
      if (builtin.thumbnail) {
        return new Blob([builtin.thumbnail.bytes.slice().buffer as ArrayBuffer], {
          type: builtin.thumbnail.mimeType,
        });
      }
      if (builtin.thumbnailUrl) {
        try {
          const response = await fetch(builtin.thumbnailUrl);
          return response.ok ? await response.blob() : undefined;
        } catch {
          return undefined;
        }
      }
      return undefined;
    }

    const plugin = await this.store.getPlugin(id);
    if (!plugin?.thumbnailPath) {
      return undefined;
    }

    const file = await this.store.files.getFile(id, plugin.thumbnailPath);
    if (!file) {
      return undefined;
    }

    return new Blob([file.bytes.slice().buffer as ArrayBuffer], {
      type: file.mimeType,
    });
  }

  async getSettings(id: string): Promise<PluginSettingsValues> {
    const plugin = await this.get(id);
    if (!plugin) {
      throw new PluginLoadError(id, `Plugin "${id}" is not installed.`);
    }

    const stored = await this.store.getSettings(id);
    return coerceSettingsValues(plugin.manifest.settings, stored?.values);
  }

  async saveSettings(
    id: string,
    values: PluginSettingsValues
  ): Promise<PluginSettingsValues> {
    const plugin = await this.store.getPlugin(id);
    if (!plugin) {
      throw new PluginLoadError(id, `Plugin "${id}" is not installed.`);
    }

    const coerced = coerceSettingsValues(plugin.manifest.settings, values);
    await this.store.putSettings({
      pluginId: id,
      values: coerced,
      updatedAt: this.now(),
    });

    return coerced;
  }

  async resetSettings(id: string): Promise<PluginSettingsValues> {
    const plugin = await this.store.getPlugin(id);
    if (!plugin) {
      throw new PluginLoadError(id, `Plugin "${id}" is not installed.`);
    }

    await this.store.deleteSettings(id);
    return getDefaultSettings(plugin.manifest.settings);
  }
}
