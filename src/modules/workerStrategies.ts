import { registerWorkerStrategies } from "@/core/jobs";
import { offlineModule } from "./offline/module";
import { syncModule } from "./sync/module";

/**
 * Register the worker strategies contributed by modules.
 *
 * The worker thread does not run the `App.tsx` bootstrap, so
 * `registerAppModules()` never runs there and every module-contributed job
 * type — "Device Sync", "Device Remove", "Offline Download" — was missing from
 * `workerStrategies`. The message handler then fell through without posting
 * `complete` or `error`, so the adapter's promise never settled, the job
 * service stayed `running` forever, and every later job queued behind it and
 * never started.
 *
 * This lives in `modules/` rather than `workers/` because the folder graph is
 * acyclic: a static `workers -> modules` import would close the loop
 * `modules/sync -> core/system -> lib/background-jobs -> workers -> modules`.
 * The worker entry loads it with a dynamic import instead, which keeps the
 * static graph acyclic while still registering before the first job runs.
 *
 * Only modules that contribute `workers` belong here, and each must stay free
 * of `.tsx` imports: the worker pulls React in and dies at boot otherwise.
 * `themes` is deliberately absent for that reason.
 *
 * @example
 * ```ts
 * registerModuleWorkerStrategies();
 * ```
 */
export function registerModuleWorkerStrategies(): () => void {
  const modules = [syncModule, offlineModule];
  const disposers = modules.map((module) =>
    registerWorkerStrategies(module.workers ?? {})
  );

  // The module's own `register` binds the ports its job bodies read — the
  // offline module's song-bytes resolver, for one. The worker never runs
  // `registerAppModules`, so without this the port stays unbound there.
  for (const module of modules) module.register?.();

  return () => {
    for (const dispose of disposers.reverse()) dispose();
  };
}
