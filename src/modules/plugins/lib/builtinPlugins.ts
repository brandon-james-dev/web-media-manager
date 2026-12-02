import type { BuiltinPlugin } from "./PluginManager";

/**
 * Port for the builtin plugin list.
 *
 * The manager is constructed with the builtins the host ships, but the list
 * belongs to the feature that owns those plugins (visualizers today). The host
 * registers it at bootstrap, so this module never imports a sibling module.
 */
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

/**
 * Port for the bundled example plugins.
 *
 * Seeding the examples is the owning feature's job, so the host registers the
 * seeder at bootstrap and this module calls it without importing a sibling.
 */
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
