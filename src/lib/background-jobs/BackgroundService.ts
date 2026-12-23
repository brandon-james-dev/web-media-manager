import { uuidv7 } from "uuidv7";
import { Subject } from "rxjs";
import { type BackgroundJob } from "@/events/background-job-events";
import { wmmBus } from "@/events";
import {
  type IJobRunner,
  JobProgressAggregator,
  type WorkerProgress,
} from "@/core/jobs";
import { browserJobRunner } from "./BrowserJobRunner";
import { sourceFingerprint } from "@/lib/sources/sourceFingerprint";
import {
  checkpointJob,
  forgetJob,
  lastCompletedAt,
  persistJob,
  recordCompletion,
} from "./jobPersistence";
import type {
  JobCompletedCallback,
  JobProgressCallback,
  ProgressPayload,
} from "./callbacks";

export class BackgroundService {
  private queue: BackgroundJob[] = [];
  /** Jobs handed to the runner and not yet finished, keyed by job id. */
  private running = new Map<string, BackgroundJob>();
  private readonly maxConcurrent?: number;
  private runner: IJobRunner;

  private jobCompletedListeners = new Set<JobCompletedCallback>();
  private jobProgressListeners = new Set<JobProgressCallback>();

  private customEventBus = new Subject<{
    eventName: string;
    payload: any;
  }>();

  private aggregator = new JobProgressAggregator();

  constructor(runner: IJobRunner = browserJobRunner, maxConcurrent?: number) {
    this.runner = runner;
    this.maxConcurrent = maxConcurrent;

    // Jobs lifecycle rides the WmmBus as `wmm.jobs.state`. Keep this
    // internal subscription in sync with the publishes in this file.
    wmmBus.on("wmm.jobs.state", (evt) => {
      if (!evt) return;
      // Ignore child job notifications entirely
      if (evt.parentJobId) return;

      if (evt.state === "progress") {
        const { checkpoint, childrenDone } = (evt.payload ??
          {}) as WorkerProgress;
        if (checkpoint !== undefined) checkpointJob(evt.jobId, checkpoint);
        if (childrenDone)
          this.aggregator.addCompletedChildren(evt.jobId, childrenDone);
        this.emitJobProgress({
          jobId: evt.jobId,
          jobType: evt.jobType ?? "",
          payload: evt.payload as WorkerProgress,
        });
      }

      if (evt.state?.startsWith("custom:")) {
        const eventName = evt.state.substring("custom:".length);
        this.emitCustom(eventName, evt.payload);
      }
    });
  }

  emitCustom(eventName: string, payload: any) {
    this.customEventBus.next({ eventName, payload });
  }

  onCustom(eventName: string, cb: (payload: any) => void) {
    const sub = this.customEventBus.subscribe((evt) => {
      if (evt.eventName === eventName) cb(evt.payload);
    });
    return () => sub.unsubscribe();
  }

  enqueue(job: Omit<BackgroundJob, "id" | "state">, jobId: string = uuidv7()) {
    if (job.type === "Bulk Import" && !job.parentJobId) {
      const sourceId = job.payload?.musicSource?.id;
      const duplicate = [...this.queue, ...this.running.values()].find(
        (j) =>
          j?.type === "Bulk Import" &&
          sourceId !== undefined &&
          j.payload?.musicSource?.id === sourceId &&
          j.state !== "canceled"
      );
      if (duplicate) return duplicate.id;
    }

    const fullJob: BackgroundJob = {
      state: "pending",
      ...job,
      id: jobId,
    };

    // If this job has a parent, register it
    if (fullJob.parentJobId) {
      this.aggregator.registerChild(fullJob.parentJobId, fullJob.id);
    }

    if (!fullJob.parentJobId) persistJob(fullJob);

    this.queue.push(fullJob);
    this.pump();
    return fullJob.id;
  }

  /**
   * How many jobs may run at once. Read lazily: the browser runner builds its
   * worker pool on first use, so asking at construction time would spawn the
   * workers before any job exists.
   */
  private get concurrency(): number {
    return Math.max(1, this.maxConcurrent ?? this.runner.capacity ?? 1);
  }

  /**
   * Start as many queued jobs as the runner can hold at once.
   *
   * The service used to run exactly one job at a time, so a pool of N workers
   * only ever had one of them busy: a second source's import waited for the
   * first to finish, and the artwork jobs a finished import enqueues waited
   * behind the next import. The pool bounds the real work; this only decides
   * how many jobs may be in flight.
   */
  private pump() {
    while (this.running.size < this.concurrency) {
      const job = this.queue.shift();
      if (!job) return;
      void this.start(job);
    }
  }

  private async start(job: BackgroundJob) {
    job.state = "running";
    this.running.set(job.id, job);

    wmmBus.publish("wmm.jobs.state", {
      state: "started",
      jobId: job.id,
      payload: job.payload,
      jobType: job.type,
      parentJobId: job.parentJobId,
      silent: job.silent,
    });

    try {
      await this.addImportSince(job);
      const result = await this.execute(job);
      this.handleCompletion(job, undefined, result);
    } catch (err) {
      this.handleCompletion(job, err);
    } finally {
      this.running.delete(job.id);
      this.pump();
    }
  }

  private async addImportSince(job: BackgroundJob) {
    const source = job.payload?.musicSource;
    if (job.type !== "Bulk Import" || job.parentJobId || !source) return;
    const since = await lastCompletedAt(
      job.type,
      source.id,
      sourceFingerprint(source)
    );
    if (since !== undefined) job.payload = { ...job.payload, since };
  }

  private handleCompletion(job: BackgroundJob, error?: any, result?: any) {
    job.state = error ? "failed" : "completed";
    // Completion listeners receive only the job, so carry the worker's
    // result on it (a device sync reports what it actually wrote).
    job.result = result;

    const source = job.payload?.musicSource;
    if (
      !error &&
      !result?.cancelled &&
      job.type === "Bulk Import" &&
      !job.parentJobId &&
      source
    ) {
      recordCompletion(job.type, source.id, sourceFingerprint(source));
    }

    // Child job: aggregate progress under its parent.
    if (job.parentJobId) {
      const { aggregate, parentDone } = this.aggregator.completeChild(
        job.parentJobId,
        job.id,
        job.state
      );

      const parent = this.aggregator.parentOf(job.parentJobId);

      wmmBus.publish("wmm.jobs.state", {
        state: "progress",
        jobId: job.parentJobId,
        jobType: parent?.type ?? job.type,
        silent: parent?.silent ?? job.silent,
        payload: parentDone
          ? {
              parent: {
                ...aggregate.parent,
                state: "completed",
              },
              child: aggregate.child,
            }
          : aggregate,
      });

      if (parentDone && parent) {
        this.aggregator.release(job.parentJobId);
        this.emitJobCompleted(parent);
      }
      return;
    }

    // Parent job with children still running
    if (this.aggregator.hasChildren(job.id)) {
      this.aggregator.setWaitingParent(job);
      return;
    }
    // Drop a baseline of already-finished children that never got new ones.
    this.aggregator.release(job.id);

    // A failed job must not be announced as a success. `job.state` is already
    // "failed" here, so publish the matching state and carry the message the
    // notification renders.
    //
    // The persisted row is dropped on every terminal state: a row without
    // `completedAt` is treated as interrupted on the next startup, so leaving
    // it behind would re-run a job that already finished. Bulk Import keeps
    // its own completion record under a separate id.
    forgetJob(job.id);

    wmmBus.publish("wmm.jobs.state", {
      state: error ? "error" : "completed",
      jobId: job.id,
      jobType: job.type,
      payload: error
        ? { message: error instanceof Error ? error.message : String(error) }
        : result,
      silent: job.silent,
    });

    this.emitJobCompleted(job);
  }

  private async execute(job: BackgroundJob) {
    try {
      const result = await this.runner.run(job);
      if (result.status === "failed") throw result.error;
      return result.result;
    } catch (error) {
      // A queued job cancelled before it ran: `cancelJob` already set the
      // state and raised the notification, so rethrowing would report the
      // same cancel a second time as a failure.
      if ((error as { name?: string })?.name === "JobCanceledError") {
        return undefined;
      }
      throw error;
    }
  }

  cancelJob(jobId: string) {
    forgetJob(jobId);

    // A running job is not in the queue, so check the running set too —
    // otherwise cancelling a job that has already started is a no-op.
    const job =
      this.running.get(jobId) ?? this.queue.find((j) => j.id === jobId);

    if (!job) return;

    job.state = "canceled";
    this.runner.cancel(jobId);

    wmmBus.publish("wmm.jobs.state", {
      state: "canceled",
      jobId,
      jobType: job.type,
      parentJobId: job.parentJobId,
      silent: job.silent,
    });

    this.emitJobCompleted(job);
  }

  onJobCompleted(cb: JobCompletedCallback) {
    this.jobCompletedListeners.add(cb);
    return () => {
      this.jobCompletedListeners.delete(cb);
    };
  }

  private emitJobCompleted(job: BackgroundJob) {
    if (!job.parentJobId) forgetJob(job.id);
    for (const cb of this.jobCompletedListeners) cb(job);
  }

  onJobProgress(cb: JobProgressCallback) {
    this.jobProgressListeners.add(cb);
    return () => {
      this.jobProgressListeners.delete(cb);
    };
  }

  private emitJobProgress(event: {
    jobId: string;
    jobType: string;
    payload: ProgressPayload;
  }) {
    for (const cb of this.jobProgressListeners) cb(event);
  }
}

export const backgroundService = new BackgroundService();
