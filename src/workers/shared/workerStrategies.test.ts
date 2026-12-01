import { beforeAll, describe, expect, it } from "vitest";
import { registerWorkerStrategies } from "@/core/jobs";
import { offlineModule } from "@/modules/offline/module";
import { syncModule } from "@/modules/sync/module";
import { workerStrategies } from "./workerStrategies";
import type { WorkerJobType } from "@/workers/WorkerJob";

const ALL_TYPES: WorkerJobType[] = [
  "Thumbnail Generation",
  "Bulk Edit",
  "Bulk Import",
  "Device Sync",
  "Device Remove",
  "Source Remove",
  "Offline Download",
];

// The device and offline jobs are contributed by their modules, so register
// them the way bootstrap does before asserting the merged table.
beforeAll(() => {
  registerWorkerStrategies(syncModule.workers ?? {});
  registerWorkerStrategies(offlineModule.workers ?? {});
});

describe("workerStrategies", () => {
  it("covers every job type with a run and a resume", () => {
    expect(Object.keys(workerStrategies).sort()).toEqual([...ALL_TYPES].sort());

    for (const type of ALL_TYPES) {
      expect(typeof workerStrategies[type].run).toBe("function");
      expect(typeof workerStrategies[type].resume).toBe("function");
    }
  });

  it("continues every type from its checkpoint", () => {
    for (const type of ALL_TYPES) {
      const plan = workerStrategies[type].resume(
        { checkpoint: { done: 3 } },
        { keep: true }
      );

      expect(plan).toEqual({
        kind: "payload",
        payload: { keep: true, resume: { done: 3 } },
        ...(type === "Bulk Import" ? { needsSourceConfig: true } : {}),
      });
    }
  });

  it("asks for a fresh source config only for an import", () => {
    const importPlan = workerStrategies["Bulk Import"].resume(
      { checkpoint: { phase: "songs", index: 3 } },
      { musicSource: { id: "loc1" } }
    );
    const syncPlan = workerStrategies["Device Sync"].resume(
      { checkpoint: { done: 3 } },
      {}
    );

    expect(importPlan).toMatchObject({ needsSourceConfig: true });
    expect(syncPlan).not.toHaveProperty("needsSourceConfig");
  });
});
