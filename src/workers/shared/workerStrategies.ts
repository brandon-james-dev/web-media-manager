import type { WorkerJobType, WorkerProgress } from "@/workers/WorkerJob";
import {
  runArtworkProcess,
  runBulkEdit,
  runBulkImport,
  runDeviceRemove,
  runDeviceSync,
  runOfflineDownload,
  runSourceRemove,
} from ".";

/**
 * How a restored job continues.
 *
 * `payload` re-enqueues the job with a resume point attached, which is what
 * every handler reads as `payload.resume`. `restart-source` re-runs the
 * source's own sync strategy instead, discarding the checkpoint.
 *
 * `needsSourceConfig` asks the caller to re-resolve the source's import config
 * before enqueueing: the persisted payload is sanitized, so a stored secret is
 * gone and the resumed run could not authenticate.
 */
export type ResumePlan =
  | {
      kind: "payload";
      payload: Record<string, unknown>;
      needsSourceConfig?: boolean;
    }
  | { kind: "restart-source"; sourceId?: string };

/**
 * One worker job strategy: how the job runs, and how it continues after a
 * restart. Both live on the same entry so a new job type cannot be added
 * without saying how it resumes.
 */
export interface WorkerStrategy {
  run(
    payload: any,
    isCancelled: () => boolean,
    reportProgress: (progress: WorkerProgress) => void,
    id?: string,
    parentJobId?: string
  ): Promise<any>;
  /**
   * Continue a job from the progress it last reported. The saved resume point
   * rides on `progress.checkpoint`; `payload` is the persisted payload, needed
   * to rebuild the job and to find an import's source.
   */
  resume(progress: WorkerProgress, payload?: any): ResumePlan;
}

/** Every handler continues from `payload.resume`, so they share one plan. */
const fromCheckpoint: WorkerStrategy["resume"] = (progress, payload) => ({
  kind: "payload",
  payload: { ...payload, resume: progress.checkpoint },
});

export const workerStrategies: Record<WorkerJobType, WorkerStrategy> = {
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
  "Device Sync": {
    run: runDeviceSync,
    resume: fromCheckpoint,
  },
  "Device Remove": {
    run: runDeviceRemove,
    resume: fromCheckpoint,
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
