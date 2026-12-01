import type { WorkerJobType } from "@/workers/WorkerJob";
import {
  fromCheckpoint,
  getRegisteredWorkerStrategies,
  type ResumePlan,
  type WorkerStrategy,
} from "@/core/jobs";
import {
  runArtworkProcess,
  runBulkEdit,
  runBulkImport,
  runOfflineDownload,
  runSourceRemove,
} from ".";

export type { ResumePlan, WorkerStrategy };

/**
 * The app's own worker strategies. A module contributes its entries through
 * `registerWorkerStrategies`, and `workerStrategies` below merges both, so a
 * module owns its job body without editing this file.
 */
const CORE_STRATEGIES: Record<string, WorkerStrategy> = {
  "Thumbnail Generation": {
    run: runArtworkProcess,
    resume: fromCheckpoint,
  },
  "Bulk Edit": {
    run: runBulkEdit,
    resume: fromCheckpoint,
  },
  "Bulk Import": {
    run: runBulkImport,
    // Continue the song loop where it stopped, so the artwork enqueued for the
    // songs already imported is not enqueued again. The sanitized payload has
    // no secret, so the caller re-resolves the source config first.
    resume: (progress, payload) => ({
      kind: "payload",
      payload: { ...payload, resume: progress.checkpoint },
      needsSourceConfig: true,
    }),
  },
  "Source Remove": {
    run: runSourceRemove,
    resume: fromCheckpoint,
  },
  "Offline Download": {
    run: runOfflineDownload,
    resume: fromCheckpoint,
  },
};

/**
 * Every worker strategy: the app's own plus whatever modules registered.
 *
 * Read through this object rather than a snapshot, so a module registered
 * during bootstrap is visible to jobs enqueued afterwards.
 */
export const workerStrategies: Record<WorkerJobType, WorkerStrategy> = new Proxy(
  {} as Record<WorkerJobType, WorkerStrategy>,
  {
    get(_target, type: string) {
      return getRegisteredWorkerStrategies()[type] ?? CORE_STRATEGIES[type];
    },
    has(_target, type: string) {
      return type in CORE_STRATEGIES || type in getRegisteredWorkerStrategies();
    },
    ownKeys() {
      return [
        ...new Set([
          ...Object.keys(CORE_STRATEGIES),
          ...Object.keys(getRegisteredWorkerStrategies()),
        ]),
      ];
    },
    getOwnPropertyDescriptor(_target, type: string) {
      const strategy =
        getRegisteredWorkerStrategies()[type as string] ??
        CORE_STRATEGIES[type as string];
      return strategy
        ? { configurable: true, enumerable: true, value: strategy }
        : undefined;
    },
  }
);

