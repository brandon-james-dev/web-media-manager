import type { WorkerJobType, WorkerProgress } from "./types";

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
 *
 * @example
 * ```ts
 * const strategy: WorkerStrategy = {
 *   run: runDeviceSync,
 *   resume: fromCheckpoint,
 * };
 * ```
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
export const fromCheckpoint: WorkerStrategy["resume"] = (progress, payload) => ({
  kind: "payload",
  payload: { ...payload, resume: progress.checkpoint },
});

const registered = new Map<string, WorkerStrategy>();

/**
 * Registers worker strategies contributed by a module. A later registration for
 * the same job type replaces the earlier one, so a module can override a
 * built-in handler. Returns a disposer that removes exactly what it added.
 *
 * @example
 * ```ts
 * const dispose = registerWorkerStrategies({ "Device Sync": strategy });
 * ```
 */
export function registerWorkerStrategies(
  strategies: Record<string, WorkerStrategy>
): () => void {
  const previous = new Map<string, WorkerStrategy | undefined>();
  for (const [type, strategy] of Object.entries(strategies)) {
    previous.set(type, registered.get(type));
    registered.set(type, strategy);
  }
  return () => {
    for (const [type, strategy] of previous) {
      if (strategy) registered.set(type, strategy);
      else registered.delete(type);
    }
  };
}

/**
 * The strategy registered for a job type, if any.
 *
 * @example
 * ```ts
 * getWorkerStrategy("Device Sync")?.run;
 * ```
 */
export function getWorkerStrategy(type: WorkerJobType): WorkerStrategy | undefined {
  return registered.get(type);
}

/**
 * Every module-registered strategy, keyed by job type.
 *
 * @example
 * ```ts
 * Object.keys(getRegisteredWorkerStrategies());
 * ```
 */
export function getRegisteredWorkerStrategies(): Record<string, WorkerStrategy> {
  return Object.fromEntries(registered);
}
