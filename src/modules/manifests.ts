/**
 * Every module manifest, re-exported as one namespace.
 *
 * `registry.ts` imports this namespace rather than each manifest by name, so
 * commenting an entry out of `APP_MODULES` leaves no unused import behind —
 * which would otherwise fail `tsc -b` and lint. Adding a module means one line
 * here and one line in the array.
 *
 * @example
 * ```ts
 * manifests.syncModule.id; // "sync"
 * ```
 *
 * @module
 */
export { lyricsModule } from "./lyrics/module";
export { metadataProvidersModule } from "./metadata-providers/module";
export { offlineModule } from "./offline/module";
export { pluginsModule } from "./plugins/module";
export { syncModule } from "./sync/module";
export { themesModule } from "./themes/module";
export { visualizersModule } from "./visualizers/module";
