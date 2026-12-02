import { fromCheckpoint } from "@/core/jobs";
import { setSyncServiceFactory } from "@/core/ports";
import { defineModule } from "@/modules/defineModule";
import { SyncService } from "./core/SyncService";
import { runDeviceRemove } from "./workers/runDeviceRemove";
import { runDeviceSync } from "./workers/runDeviceSync";

/**
 * Device sync: detection, the sync service, the sync UI and the two device
 * worker jobs.
 *
 * The job bodies live in this module and are contributed through `workers`, so
 * `workers/shared/workerStrategies.ts` never imports a module.
 *
 * @example
 * ```ts
 * registerAppModules(); // registers "Device Sync" and "Device Remove"
 * ```
 */
export const syncModule = defineModule({
  id: "sync",
  folders: ["components", "core", "events", "hooks", "i18n", "lib", "models", "providers", "workers"],
  workers: {
    "Device Sync": { run: runDeviceSync, resume: fromCheckpoint },
    "Device Remove": { run: runDeviceRemove, resume: fromCheckpoint },
  },
  register: () => setSyncServiceFactory(() => new SyncService()),
});
