import { describe, expect, it, vi } from "vite-plus/test";
import type { IJobRunner, Job } from "@/core/jobs";
import { BackgroundService } from "./BackgroundService";

/**
 * Reproduction of the reported stall, at the service level.
 *
 * The console showed `enqueue: queued { running: true, queueLength: 4 }` and
 * then nothing: a job was already holding the runner and never finished, so
 * the sync — and every delete after it — queued behind it forever. The cause
 * was the worker pool dropping a queued job's promise, which left `execute`
 * awaiting a promise that could never settle.
 *
 * This pins the service contract: once the running job finishes, the queued
 * job must start and the service must drain.
 */

vi.mock("@/events", () => ({
  wmmBus: {
    publish: () => undefined,
    on: () => () => undefined,
  },
}));
vi.mock("@/lib/sources/sourceFingerprint", () => ({
  sourceFingerprint: () => "fp",
}));
vi.mock("./jobPersistence", () => ({
  checkpointJob: () => undefined,
  forgetJob: () => undefined,
  lastCompletedAt: async () => undefined,
  persistJob: () => undefined,
  recordCompletion: () => undefined,
}));

function deferredRunner() {
  const started: string[] = [];
  const pending: { id: string; resolve: (v: any) => void }[] = [];

  const runner: IJobRunner = {
    run: (job: Job) =>
      new Promise((resolve) => {
        started.push(job.id);
        pending.push({ id: job.id, resolve });
      }),
    cancel: () => undefined,
  };

  return { runner, started, pending };
}

describe("BackgroundService queueing", () => {
  it("starts a job queued behind a running one", async () => {
    const { runner, started, pending } = deferredRunner();
    const service = new BackgroundService(runner);

    service.enqueue({ type: "Device Sync", payload: {} } as never, "job-1");
    service.enqueue({ type: "Device Sync", payload: {} } as never, "job-2");

    // Only the first job may be running; the second waits its turn.
    await vi.waitFor(() => {
      expect(started).toEqual(["job-1"]);
    });

    pending[0]!.resolve({ summary: {} });

    await vi.waitFor(() => {
      expect(started).toEqual(["job-1", "job-2"]);
    });

    pending[1]!.resolve({ summary: {} });
  });
});
