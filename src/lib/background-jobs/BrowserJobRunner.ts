import { getWorkerPool } from "@/workers";
import type { Job, IJobRunner, JobRunnerResult } from "@/core/jobs";

/**
 * Browser platform's IJobRunner: dispatches jobs to the web Worker pool.
 *
 * The WorkerPool itself reports fine-grained `progress` and `error` events to
 * `@/events/background-job-events`; this adapter only normalizes the outcome
 * into the contract's `JobRunnerResult` and forwards cancellations.
 */
export class BrowserJobRunner implements IJobRunner {
  private pool: ReturnType<typeof getWorkerPool> | null = null;

  /** Construct the pool on first use, so importing this module spawns no workers. */
  private getPool(): ReturnType<typeof getWorkerPool> {
    this.pool ??= getWorkerPool();
    return this.pool;
  }

  async run(job: Job): Promise<JobRunnerResult> {
    try {
      const result = await this.getPool().runJob(job);
      return { status: "completed", result };
    } catch (error) {
      return { status: "failed", error };
    }
  }

  /** One job per worker in the pool. */
  get capacity(): number {
    return this.getPool().size;
  }

  cancel(jobId: string): void {
    this.pool?.cancel(jobId);
  }
}

export const browserJobRunner: IJobRunner = new BrowserJobRunner();
