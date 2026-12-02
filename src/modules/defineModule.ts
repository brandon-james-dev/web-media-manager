import {
  MODULE_FOLDERS,
  isModuleFolder,
  type ModuleManifest,
} from "./types";

/**
 * Declares a module, rejecting a folder name that is not one of the `src` root
 * folders. The check runs at module load, so a typo fails at startup rather
 * than silently creating a folder outside the boundary.
 *
 * @example
 * ```ts
 * export const visualizersModule = defineModule({
 *   id: "visualizers",
 *   folders: ["core", "lib", "components"],
 * });
 * ```
 */
export function defineModule<const T extends ModuleManifest>(manifest: T): T {
  for (const folder of manifest.folders) {
    if (!isModuleFolder(folder)) {
      throw new Error(
        `[modules] ${manifest.id} declares "${folder}", which is not a folder ` +
          `at the root of src. A module may only contain: ${MODULE_FOLDERS.join(", ")}.`
      );
    }
  }
  return manifest;
}
