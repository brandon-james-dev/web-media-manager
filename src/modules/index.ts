/**
 * Modules: vertical slices that mirror the `src` root.
 *
 * A module lives at `src/modules/<id>/` and may contain any of the folders
 * found at the root of `src` — `components/`, `core/`, `lib/`, `workers/`,
 * `hooks/`, `providers/`, `models/` and the rest. Its `index.ts` is its only
 * public API: components inside the module import their own folders directly,
 * everything outside imports the module's `index.ts` and nothing deeper.
 *
 * That gives a developer three things: a folder they can work in without
 * touching another feature, a boundary the architecture test enforces, and one
 * file that says which APIs reach the components.
 *
 * @example
 * ```ts
 * import { defineModule } from "@/modules";
 *
 * export const visualizersModule = defineModule({
 *   id: "visualizers",
 *   folders: ["core", "lib", "components", "hooks", "providers"],
 * });
 * ```
 * @example
 * ```ts
 * import { VisualizerProvider } from "@/modules/visualizers";
 * ```
 * @example
 * ```ts
 * // Drop a feature for debugging by commenting out its array entry.
 * export const APP_MODULES = [manifests.visualizersModule];
 * ```
 *
 * @module
 */
export { defineModule } from "./defineModule";
export {
  APP_MODULES,
  isModuleEnabled,
  registerAppModules,
} from "./registry";
export type { ModuleId } from "./registry";
export { MODULE_FOLDERS, isModuleFolder } from "./types";
export type { ModuleFolder, ModuleManifest } from "./types";
