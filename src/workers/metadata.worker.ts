import type { WorkerJob } from "@/workers";
import { workerStrategies } from "./shared";
import { registerBrowserMetadataReader } from "@/lib/metadata/reader/browserMetadataReader";
import { registerBrowserStoreProvider } from "@/lib/persistence/browser/storeProvider";
import { registerTagLibTagWriter } from "@/lib/metadata/registerTagWriter";
import { registerBrowserSourceProvider } from "@/lib/persistence/browser/sourcesProvider";

// Workers run in their own thread and do not execute App.tsx bootstrap, so
// the core ports must be registered here before any job dispatches.
registerBrowserMetadataReader();
registerBrowserStoreProvider();
registerTagLibTagWriter();
registerBrowserSourceProvider();

// Module-contributed worker strategies must be registered here too: without
// them the worker had no "Device Sync" handler, fell through the lookup
// without answering, and the job hung forever.
//
// Loaded dynamically because a static `workers -> modules` import would close
// the folder cycle the architecture test forbids. Awaiting the promise in the
// message handler guarantees registration before the first job is looked up.
const moduleStrategiesReady = import("@/modules/workerStrategies").then(
  (module) => {
    module.registerModuleWorkerStrategies();
  }
);

// Cancellation is tracked per job. A single flag was never reset, so one
// cancelled job left this worker cancelling every job it ran afterwards.
const cancelledJobs = new Set<string>();

self.onmessage = async (event: MessageEvent<any>) => {
  const msg = event.data;

  console.log("[sync-trace] worker: onmessage", {
    id: msg?.id,
    type: msg?.type,
    jobType: msg?.type,
    state: msg?.state,
  });

  if (msg as WorkerJob) {
    // job message
    const job: WorkerJob = msg;

    // cancellation message
    if (job.state === "canceled") {
      cancelledJobs.add(job.id);
      return;
    }

    await moduleStrategiesReady;

    const strategy = workerStrategies[job.type];

    console.log("[sync-trace] worker: strategy lookup", {
      jobType: job.type,
      found: Object.hasOwn(workerStrategies, job.type),
      registered: Object.keys(workerStrategies),
    });

    if (Object.hasOwn(workerStrategies, job.type)) {
      // A throwing handler must answer with an `error` message. Without this
      // the rejection escaped the async listener as an unhandled rejection,
      // the adapter never saw `complete` or `error`, and its promise never
      // settled — the job hung with no checkpoint and no notification.
      try {
        const result = await strategy.run(
          job.payload,
          () => cancelledJobs.has(job.id),
          (progress) => {
            self.postMessage({
              id: job.id,
              type: "progress",
              jobType: job.type,
              ...progress,
            });
          },
          job.id,
          job.parentJobId
        );

        self.postMessage({
          id: job.id,
          type: "complete",
          jobType: job.type,
          result,
        });
      } catch (error) {
        self.postMessage({
          id: job.id,
          type: "error",
          jobType: job.type,
          error: error instanceof Error ? error.message : String(error),
        });
      }
    } else {
      // No handler for this job type. Answering is mandatory: falling through
      // silently left the adapter's promise pending forever, so the job
      // service stayed `running` and every later job queued behind it.
      self.postMessage({
        id: job.id,
        type: "error",
        jobType: job.type,
        error: `No worker strategy registered for "${job.type}"`,
      });
    }
  }
};
