import { defineModule } from "@/modules/defineModule";
import {
  setBuiltinPluginsProvider,
  setExampleSeederProvider,
} from "@/core/plugins";
import { BUILTIN_VISUALIZERS } from "./lib/builtin";
import { ensureExampleVisualizers } from "./lib/seedExampleVisualizers";
import type { ModuleManifest } from "@/modules/types";

/**
 * The visualizers module: plugin runtime, built-in visualizers and the views
 * that mount them.
 *
 * @example
 * ```ts
 * visualizersModule.folders; // ["core", "lib", "components", "hooks", "providers"]
 * ```
 */
export const visualizersModule: ModuleManifest = defineModule({
  id: "visualizers",
  folders: ["components", "core", "events", "hooks", "i18n", "lib", "providers"],
  register: () => {
    setBuiltinPluginsProvider(() => BUILTIN_VISUALIZERS);
    setExampleSeederProvider(ensureExampleVisualizers);
  },
});
