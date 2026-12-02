/**
 * Ports for the builtin plugin list and the example-plugin seeder.
 *
 * The plugin manager is constructed with the builtins the host ships, but the
 * list belongs to the feature that owns those plugins (visualizers today).
 * Binding it here — in core, which every module may import — keeps the owning
 * module from importing the plugin module, so the two never depend on each
 * other.
 *
 * @example
 * ```ts
 * setBuiltinPluginsProvider(() => BUILTIN_VISUALIZERS);
 * getBuiltinPlugins(); // the registered list
 * ```
 *
 * @module
 */
import type { VisualizerPluginManifest } from "./contracts";
import type { VisualizerPluginModule } from "./contracts/VisualizerPlugin";

/** A plugin the host ships, already available without an install. */
export interface BuiltinPlugin {
  manifest: VisualizerPluginManifest;
  /** Already-imported entry module; a built-in needs no blob or transpile. */
  module?: VisualizerPluginModule;
  thumbnail?: { bytes: Uint8Array; mimeType: string };
  /** Bundled asset URL, fetched on demand instead of held in memory. */
  thumbnailUrl?: string;
}

let builtinPluginsProvider: (() => readonly BuiltinPlugin[]) | null = null;

/** Register the builtin plugin list during bootstrap. */
export function setBuiltinPluginsProvider(
  provider: () => readonly BuiltinPlugin[]
): void {
  builtinPluginsProvider = provider;
}

/** The builtin plugins the host ships, or none when nothing is registered. */
export function getBuiltinPlugins(): readonly BuiltinPlugin[] {
  return builtinPluginsProvider?.() ?? [];
}

let exampleSeederProvider: (() => Promise<void>) | null = null;

/** Register the example-plugin seeder during bootstrap. */
export function setExampleSeederProvider(
  provider: () => Promise<void>
): void {
  exampleSeederProvider = provider;
}

/** Seed the bundled example plugins, if a seeder is registered. */
export async function runExampleSeeder(): Promise<void> {
  await exampleSeederProvider?.();
}
