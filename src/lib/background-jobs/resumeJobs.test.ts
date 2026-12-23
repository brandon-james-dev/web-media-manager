import { beforeAll, beforeEach, describe, expect, it, vi } from "vite-plus/test";
import { registerWorkerStrategies } from "@/core/jobs";
import { offlineModule } from "@/modules/offline/module";
import { syncModule } from "@/modules/sync/module";

const { enqueue, takeInterruptedJobs, forgetJob, getSources, sync } = vi.hoisted(() => ({
  enqueue: vi.fn(() => "job-id"),
  takeInterruptedJobs: vi.fn(async () => [] as any[]),
  forgetJob: vi.fn(),
  getSources: vi.fn(async () => [] as any[]),
  sync: vi.fn(async () => "handle"),
}));

vi.mock("./BackgroundService", () => ({ backgroundService: { enqueue } }));

// Device jobs come from the sync module; register them as bootstrap does.
beforeAll(() => {
  registerWorkerStrategies(syncModule.workers ?? {});
  registerWorkerStrategies(offlineModule.workers ?? {});
});
vi.mock("./jobPersistence", () => ({ takeInterruptedJobs, forgetJob }));
vi.mock("@/core/ports", () => ({
  getSourcesStore: () => ({ getSources }),
  getPreferenceStore: () => ({
    get: () => null,
    set: () => undefined,
    remove: () => undefined,
  }),
}));
vi.mock("@/lib/sources", () => ({ getStrategy: () => ({ sync }) }));
vi.mock("@/lib/sources/config", () => ({
  getMusicSourceImportConfig: vi.fn(async (source: { id: string }) => ({
    sourceId: source.id,
    secret: "resolved",
  })),
}));

const { resumeInterruptedJobs } = await import("./resumeJobs");

const persisted = (over: Record<string, unknown>) => ({
  id: "j1",
  type: "Device Sync",
  payload: { device: { id: "dev-1" } },
  ownerId: "tab-old",
  createdAt: 1,
  updatedAt: 2,
  ...over,
});

/**
 * Every job type is restored with its checkpoint, so an interrupted run
 * continues instead of starting over. Imports are the exception: they restart
 * through their source's strategy so credentials are resolved fresh.
 */

describe("resumeInterruptedJobs", () => {
  beforeEach(() => {
    enqueue.mockClear();
    takeInterruptedJobs.mockClear();
    forgetJob.mockClear();
    getSources.mockClear();
    sync.mockClear();
  });

  it("resumes every job type with its checkpoint", async () => {
    takeInterruptedJobs.mockResolvedValue([
      persisted({
        id: "sync-1",
        type: "Device Sync",
        checkpoint: { done: 4 },
      }),
      persisted({
        id: "remove-1",
        type: "Device Remove",
        checkpoint: { done: 2 },
      }),
      persisted({
        id: "source-1",
        type: "Source Remove",
        checkpoint: { done: 25 },
      }),
      persisted({
        id: "offline-1",
        type: "Offline Download",
        checkpoint: { done: 7 },
      }),
      persisted({
        id: "art-1",
        type: "Thumbnail Generation",
        checkpoint: { done: 1 },
      }),
    ]);

    await resumeInterruptedJobs();

    expect(enqueue).toHaveBeenCalledTimes(5);
    expect(forgetJob).not.toHaveBeenCalled();

    // The checkpoint travels as `payload.resume`, which is what each handler
    // reads to continue.
    expect(enqueue).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        type: "Device Sync",
        payload: expect.objectContaining({ resume: { done: 4 } }),
      }),
      "sync-1",
    );
    expect(enqueue).toHaveBeenNthCalledWith(
      4,
      expect.objectContaining({
        type: "Offline Download",
        payload: expect.objectContaining({ resume: { done: 7 } }),
      }),
      "offline-1",
    );
  });

  it("resumes an import at its song index with a fresh config", async () => {
    getSources.mockResolvedValue([{ id: "loc1", kind: "local" }]);
    takeInterruptedJobs.mockResolvedValue([
      persisted({
        id: "import-1",
        type: "Bulk Import",
        payload: { musicSource: { id: "loc1" } },
        checkpoint: { phase: "songs", index: 3 },
      }),
    ]);

    const restored = await resumeInterruptedJobs();

    // The checkpoint travels as `payload.resume`, so the handler continues the
    // song loop at index 3 instead of re-importing from zero.
    expect(enqueue).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "Bulk Import",
        payload: expect.objectContaining({
          resume: { phase: "songs", index: 3 },
          musicSourceConfig: expect.anything(),
        }),
      }),
      "import-1",
    );
    expect(restored).toEqual(new Set(["loc1"]));
    expect(forgetJob).not.toHaveBeenCalled();
  });

  it("drops an import whose source is gone", async () => {
    getSources.mockResolvedValue([]);
    takeInterruptedJobs.mockResolvedValue([
      persisted({
        id: "import-2",
        type: "Bulk Import",
        payload: { musicSource: { id: "missing" } },
        checkpoint: { phase: "songs", index: 1 },
      }),
    ]);

    await resumeInterruptedJobs();

    expect(forgetJob).toHaveBeenCalledWith("import-2");
    expect(enqueue).not.toHaveBeenCalled();
  });
});
