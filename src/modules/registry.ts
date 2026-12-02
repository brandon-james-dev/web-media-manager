import { registerModules, type AppModule } from "@/core/modules";
import { registerWorkerStrategies } from "@/core/jobs";
import { registerDbTables } from "@/lib/persistence/dexie/dbTables";
import type { ModuleManifest } from "./types";
import { lyricsModule } from "./lyrics/module";
import { metadataProvidersModule } from "./metadata-providers/module";
import { offlineModule } from "./offline/module";
import { pluginsModule } from "./plugins/module";
import { syncModule } from "./sync/module";
import { themesModule } from "./themes/module";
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
  lyricsModule,
  metadataProvidersModule,
  offlineModule,
  pluginsModule,
  syncModule,
  themesModule,
  visualizersModule,
  // sourcesModule,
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

/**
 * Registers the app's modules at bootstrap: first every module's Dexie tables,
 * then each module's own registration. Tables go first so the database schema
 * is complete before any store opens.
 *
 * @example
 * ```ts
 * const dispose = registerAppModules();
 * import.meta.hot?.dispose(dispose);
 * ```
 */
export function registerAppModules(): () => void {
  const disposeTables = registerDbTables(
    APP_MODULES.flatMap((module) => module.tables ?? [])
  );
  const disposeWorkers = APP_MODULES.map((module) =>
    registerWorkerStrategies(module.workers ?? {})
  );
  const disposeModules = registerModules(
    APP_MODULES.map(
      (module): AppModule => ({
        id: module.id,
        namespace: module.id,
        register: () => module.register?.() ?? undefined,
      })
    )
  );
  return () => {
    disposeModules();
    for (const dispose of disposeWorkers.reverse()) dispose();
    disposeTables();
  };
}
