import type { ModuleManifest } from "./types";
import { persistenceModule } from "./persistence/module";
import { visualizersModule } from "./visualizers/module";

/**
 * Every module the application registers, in boot order.
 *
 * This list is the debug switch. Commenting out an entry drops that feature
 * from the running app — no code deletion, no build flag, no runtime toggle to
 * reset afterwards. Uncomment it to bring the feature back.
 *
 * @example
 * ```ts
 * export const APP_MODULES: readonly ModuleManifest[] = [
 *   visualizersModule,
 *   // syncModule,   ← commented out: sync is dropped for this run
 * ];
 * ```
 */
export const APP_MODULES: readonly ModuleManifest[] = [
  persistenceModule,
  visualizersModule,
  // syncModule,
  // themesModule,
  // pluginsModule,
  // sourcesModule,
  // offlineModule,
  // lyricsModule,
  // metadataModule,
];

/**
 * The ids of the modules currently registered, in boot order. A commented-out
 * entry is absent here, which is how a dropped feature is detected.
 *
 * @example
 * ```ts
 * enabledModuleIds().includes("sync"); // false while syncModule is commented out
 * ```
 */
export function enabledModuleIds(): readonly string[] {
  return APP_MODULES.map((module) => module.id);
}

/**
 * Whether a module is registered in {@link APP_MODULES}. Consumers that must
 * tolerate a dropped feature ask this instead of importing the module.
 *
 * @example
 * ```ts
 * if (!isModuleEnabled("sync")) return null;
 * ```
 */
export function isModuleEnabled(id: string): boolean {
  return APP_MODULES.some((module) => module.id === id);
}
