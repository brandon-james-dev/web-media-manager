import { describe, expect, it, vi } from "vite-plus/test";
import { WorkerPool } from "./WorkerPool";
import type { IWorkerAdapter } from "./IWorkerAdapter";

/**
 * Reproduction: a job queued behind a busy pool never settles.
 *
 * `runJob` returns a promise. When every worker is busy the job is pushed to
 * the internal queue, but the promise's resolve/reject are dropped, and
 * `processQueue` re-enters `runJob` to build a second promise nobody awaits.
 * The caller's promise therefore never settles, so the job runner above it
 * never returns and the service stays "running" forever — every later job,
 * sync and delete alike, queues behind it and never starts.
 */

vi.mock("@/events", () => ({ wmmBus: { publish: () => undefined } }));

function deferredAdapter() {
  const pending: { resolve: (v: unknown) => void }[] = [];
  const adapter: IWorkerAdapter = {
    runJob: () =>
      new Promise((resolve) => {
        pending.push({ resolve });
      }),
    cancel: () => undefined,
  };
  return { adapter, pending };
}

describe("WorkerPool queueing", () => {
  it("settles a job that was queued behind a busy worker", async () => {
    const { adapter, pending } = deferredAdapter();
    const pool = new WorkerPool(() => adapter, 1);

    const first = pool.runJob({ id: "job-1", type: "Device Sync" } as never);
    const second = pool.runJob({ id: "job-2", type: "Device Sync" } as never);

    let secondSettled = false;
    void second.then(() => {
      secondSettled = true;
    });

    // Free the only worker; the queued job must now be dispatched and settle.
    pending[0]!.resolve("first-result");
    await first;

    await vi.waitFor(() => {
      expect(pending.length).toBe(2);
    });

    pending[1]!.resolve("second-result");

    await expect(second).resolves.toBe("second-result");
    expect(secondSettled).toBe(true);
  });

  it("settles a queued job that is cancelled before it runs", async () => {
    const { adapter, pending } = deferredAdapter();
    const pool = new WorkerPool(() => adapter, 1);

    const first = pool.runJob({ id: "job-1", type: "Device Sync" } as never);
    const second = pool.runJob({ id: "job-2", type: "Device Sync" } as never);

    pool.cancel("job-2");

    await expect(second).rejects.toThrow(/canceled/);

    pending[0]!.resolve("first-result");
    await expect(first).resolves.toBe("first-result");
  });
});
