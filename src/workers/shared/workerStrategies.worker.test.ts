import { describe, expect, it, vi } from "vite-plus/test";

/**
 * Reproduction: the worker has no "Device Sync" strategy.
 *
 * The worker thread never runs the `App.tsx` bootstrap, so
 * `registerAppModules()` never runs there. Module-contributed job types are
 * therefore absent from `workerStrategies`, and the message handler's
 * `Object.hasOwn(workerStrategies, job.type)` guard is false — it posts
 * neither `complete` nor `error`, so the adapter's promise never settles and
 * the job service stays `running` forever.
 *
 * The console showed exactly that: `worker: onmessage` then
 * `worker: strategy lookup`, and nothing after it.
 */

vi.mock("@/events", () => ({
  wmmBus: { publish: () => undefined, on: () => () => undefined },
}));

const { workerStrategies } = await import("@/workers/shared/workerStrategies");
const { registerModuleWorkerStrategies } = await import("@/modules/workerStrategies");

describe("worker strategy registry", () => {
  it("has no Device Sync strategy before modules are registered", () => {
    const hasSync = Object.hasOwn(workerStrategies, "Device Sync");
    const hasRemove = Object.hasOwn(workerStrategies, "Device Remove");

    console.log("before:", Object.keys(workerStrategies));

    // This is the defect: the worker cannot run the job it was handed.
    expect(hasSync).toBe(false);
    expect(hasRemove).toBe(false);
  });

  it("registers the module strategies the worker needs", () => {
    registerModuleWorkerStrategies();

    console.log("after:", Object.keys(workerStrategies));

    expect(Object.hasOwn(workerStrategies, "Device Sync")).toBe(true);
    expect(Object.hasOwn(workerStrategies, "Device Remove")).toBe(true);
    expect(Object.hasOwn(workerStrategies, "Offline Download")).toBe(true);
  });
});
