import { BrowserWorkerAdapter, WorkerPool } from "@/workers";

let instance: WorkerPool | null = null;

/**
 * Workers to spawn: one per core, capped so a many-core machine does not keep
 * a dozen idle workers (and their bundles) alive. The service runs at most
 * this many jobs at once, so the cap also bounds concurrent imports.
 */
const MAX_WORKERS = 4;

export function getWorkerPool() {
  if (!instance) {
    const cores = navigator.hardwareConcurrency || 1;
    instance = new WorkerPool(
      () => new BrowserWorkerAdapter(),
      Math.max(1, Math.min(cores, MAX_WORKERS))
    );
  }
  return instance;
}
