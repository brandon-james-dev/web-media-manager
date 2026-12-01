import { defineModule } from "@/modules/defineModule";
import type { ModuleManifest } from "@/modules/types";

/**
 * The persistence module: the Dexie schema, the browser and file stores, and
 * the providers that bind the core's ports to them.
 *
 * @example
 * ```ts
 * persistenceModule.folders; // ["lib"]
 * ```
 */
export const persistenceModule: ModuleManifest = defineModule({
  id: "persistence",
  folders: ["lib"],
});
