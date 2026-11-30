import { getSourcesStore } from "@/core/ports";
import { getStrategy } from "@/lib/sources";
import { getMusicSourceImportConfig } from "@/lib/sources/config";
import { workerStrategies } from "@/workers/shared/workerStrategies";
import { backgroundService } from "./BackgroundService";
import { forgetJob, takeInterruptedJobs } from "./jobPersistence";

/**
 * Restore jobs a previous session left unfinished (browser closed or crashed
 * mid-job). Every job type is restored: each handler reads its saved
 * checkpoint as `payload.resume` and continues from there rather than
 * starting over — a bulk import resumes at the song index it stopped on and
 * re-enqueues artwork only for earlier songs that still have none.
 *
 * How a type continues is the resume half of its worker strategy, so this
 * function only dispatches on the plan it returns.
 *
 * Returns the ids of sources whose import was restored, so the startup
 * resync does not queue a second one.
 */
export async function resumeInterruptedJobs(): Promise<Set<string>> {
  const restoredSourceIds = new Set<string>();
  const interrupted = await takeInterruptedJobs();
  if (interrupted.length === 0) return restoredSourceIds;

  const sources = await getSourcesStore().getSources();

  for (const job of interrupted) {
    const plan = workerStrategies[job.type].resume(
      { checkpoint: job.checkpoint },
      job.payload
    );

    if (plan.kind === "restart-source") {
      forgetJob(job.id);
      const source = sources.find((s) => s.id === plan.sourceId);
      if (!source) continue;
      const handle = await getStrategy(source.kind)?.sync?.({
        source,
        silent: job.silent,
      });
      if (handle) restoredSourceIds.add(source.id);
      continue;
    }

    let payload = plan.payload;

    if (plan.needsSourceConfig) {
      // The stored payload was sanitized, so the secret is gone. Resolve it
      // here on the main thread, or the resumed run cannot authenticate.
      const sourceId = (payload.musicSource as { id?: string } | undefined)?.id;
      const source = sources.find((s) => s.id === sourceId);
      if (!source) {
        forgetJob(job.id);
        continue;
      }
      payload = {
        ...payload,
        musicSource: source,
        musicSourceConfig: await getMusicSourceImportConfig(source),
      };
      restoredSourceIds.add(source.id);
    }

    backgroundService.enqueue(
      {
        type: job.type,
        silent: job.silent,
        payload,
      },
      job.id
    );
  }

  return restoredSourceIds;
}
