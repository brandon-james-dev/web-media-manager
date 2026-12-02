import { registerModules, type AppModule } from "@/core/modules";
import { registerWorkerStrategies } from "@/core/jobs";
import { registerDbTables } from "@/lib/persistence/dexie/dbTables";
import type { ModuleManifest } from "./types";
import * as manifests from "./manifests";

/**
 * Every module the application registers, in boot order.
 *
 * This array is the only list to manage. Commenting an entry out drops that
 * feature from the running app — no code deletion, no build flag, no runtime
 * toggle to reset afterwards. Uncomment it to bring the feature back.
 *
 * The manifests arrive through the {@link manifests} namespace rather than one
 * import each, so a commented-out line leaves no unused import behind, which
 * would otherwise fail `tsc -b` and lint.
 *
 * @example
 * ```ts
 * export const APP_MODULES: readonly ModuleManifest[] = [
 *   manifests.visualizersModule,
 *   // manifests.syncModule,   ← commented out: sync is dropped for this run
 * ];
 * ```
 */
export const APP_MODULES: readonly Manifest[] = [
  manifests.lyricsModule,
  manifests.metadataProvidersModule,
  manifests.offlineModule,
  manifests.pluginsModule,
  manifests.syncModule,
  manifests.themesModule,
  manifests.visualizersModule,
];

/** One manifest the catalog knows about, with its literal id. */
type Manifest = (typeof manifests)[keyof typeof manifests] & ModuleManifest;

/** A module id the manifests declare. */
export type ModuleId = Manifest["id"];

/**
 * Whether a module is listed in {@link APP_MODULES}. Consumers that must
 * tolerate a dropped feature ask this instead of importing the module.
 *
 * @example
 * ```ts
 * if (!isModuleEnabled("sync")) return null;
 * ```
 */
export function isModuleEnabled(id: ModuleId): boolean {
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
