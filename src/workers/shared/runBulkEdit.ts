import { uuidv7 } from "uuidv7";
import { updateTags } from "@/core/metadata";
import { getStore } from "@/core/ports";
import type { BackgroundJob } from "@/events/background-job-events";
import type { ITagData } from "@/kernel/contracts";
import type { CoverUpdate } from "@/lib/metadata/writer/applySongEdits";
import type { Song } from "@/models/Song";
import type { WorkerProgress } from "../WorkerJob";

export async function runBulkEdit(
  payload: {
    songIds: string[];
    edits: Partial<ITagData>;
    /** Cover picked once for the whole selection, applied to every song. */
    cover?: CoverUpdate;
    resume?: { done?: number };
  },
  _isCancelled: () => boolean,
  reportProgress: (p: WorkerProgress) => void,
  _jobId?: string,
  parentJobId?: string,
) {
  const { songIds, edits, cover } = payload;

  const total = songIds.length;
  const start = Math.min(payload.resume?.done ?? 0, total);
  let processed = 0;

  for (let i = start; i < total; i++) {
    const id = songIds[i];
    let metadata: Song | null = null;

    try {
      metadata = await getStore().get(id);
      if (!metadata) continue;
    } catch {
      continue;
    }

    const updated = await updateTags(metadata, edits, cover);

    // The artwork store is separate from the song row, so the new cover only
    // reaches the UI once its thumbnails are rebuilt. A worker cannot reach
    // the job service, so the child job goes over the adapter's message.
    if (cover && parentJobId) {
      self.postMessage({
        type: "enqueueJob",
        job: {
          id: uuidv7(),
          parentJobId,
          state: "pending",
          type: "Thumbnail Generation",
          payload: { song: updated },
        } as BackgroundJob,
      });
    }

    processed++;

    reportProgress({
      index: i,
      total,
      percent: (i + 1) / total,
      label: `Updated ${processed + start} of ${total}`,
      // The song provider merges this into the library so the edited rows
      // refresh without waiting for the next full scan.
      data: updated,
      checkpoint: { done: i + 1 },
    });
  }

  return { processed };
}
