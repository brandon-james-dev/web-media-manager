import type { WorkerJob } from "@/workers";
import type { IWorkerAdapter } from "./IWorkerAdapter";
import { wmmBus } from "@/events";

/** A job waiting for a free worker, with the promise it must settle. */
interface QueuedJob {
  job: WorkerJob;
  resolve: (value: any) => void;
  reject: (reason?: any) => void;
}

/** Thrown to settle a queued job that was cancelled before it ran. */
export class JobCanceledError extends Error {
  constructor(jobId: string) {
    super(`Job ${jobId} was canceled before it started`);
    this.name = "JobCanceledError";
  }
}

export class WorkerPool {
  private workers: IWorkerAdapter[] = [];
  private busy: Set<number> = new Set();
  private queue: QueuedJob[] = [];

  constructor(createWorker: () => IWorkerAdapter, size: number) {
    for (let i = 0; i < size; i++) {
      this.workers.push(createWorker());
    }
  }

  /** How many jobs the pool can run at once. */
  get size(): number {
    return this.workers.length;
  }

  runJob(job: WorkerJob): Promise<any> {
    return new Promise((resolve, reject) => {
      this.dispatch({ job, resolve, reject });
    });
  }

  /**
   * Hand a job to a free worker, or park it with its promise intact.
   *
   * The queued entry carries `resolve`/`reject` because the caller's promise
   * is created once, in `runJob`. Pushing the bare job and re-entering
   * `runJob` from `processQueue` built a second promise nobody awaited, so the
   * original never settled: the job runner above never returned, the service
   * stayed "running" forever, and every later job — sync and delete alike —
   * queued behind it and never started.
   */
  private dispatch(entry: QueuedJob) {
    const { job } = entry;

    for (let i = 0; i < this.workers.length; i++) {
      if (!this.busy.has(i)) {
        this.busy.add(i);

        this.workers[i]
          .runJob(job, (progressMsg) => {
            wmmBus.publish("wmm.jobs.state", {
              state: "progress",
              jobId: job.id,
              jobType: job.type,
              parentJobId: job.parentJobId,
              silent: job.silent,
              payload: progressMsg,
            });
          })
          .then(entry.resolve)
          .catch((reason) => {
            wmmBus.publish("wmm.jobs.state", {
              state: "error",
              jobId: job.id,
              jobType: job.type,
              parentJobId: job.parentJobId,
              silent: job.silent,
              payload: reason,
            });
            entry.reject(reason);
          })
          .finally(() => {
            this.busy.delete(i);
            this.processQueue();
          });

        return;
      }
    }

    this.queue.push(entry);
  }

  private processQueue() {
    if (this.queue.length === 0) return;

    const next = this.queue.shift();
    if (!next) return;

    this.dispatch(next);
  }

  cancel(jobId: string) {
    // Cancel queued jobs: settle their promises, or the caller waits forever
    // for a job that will never run.
    const canceled = this.queue.filter((entry) => entry.job.id === jobId);
    this.queue = this.queue.filter((entry) => entry.job.id !== jobId);
    for (const entry of canceled) {
      entry.reject(new JobCanceledError(jobId));
    }

    // cancel running jobs
    for (const worker of this.workers) {
      worker.cancel(jobId);
    }
  }
}
