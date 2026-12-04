import { SyncService } from "@/modules/sync/core/SyncService";
import type { SyncSummary } from "@/modules/sync/lib/writers/ISyncStrategy";
import type { Playlist, Song } from "@/models";
import type { SyncDevice } from "@/modules/sync/models";
import type { WorkerProgress } from "@/workers/WorkerJob";

/** Thrown from the progress callback to stop a run that was cancelled. */
class SyncCanceled extends Error {
  constructor() {
    super("Sync canceled");
    this.name = "SyncCanceled";
  }
}

/** The worker job's result, read by the provider when the job completes. */
export interface DeviceSyncResult {
  cancelled: boolean;
  /** What was written; absent for a cancelled run. */
  summary?: SyncSummary;
}

/**
 * Write a sync queue to a device inside the worker pool.
 *
 * The device's directory handle and the queue travel in the payload: both are
 * structured-cloneable, so the worker opens the device itself rather than
 * proxying every file read back to the main thread. Progress is reported per
 * song so the UI can fill the sync button.
 */
export async function runDeviceSync(
  payload: {
    device: SyncDevice;
    songs: Song[];
    playlists: Playlist[];
    /** Resume point from an interrupted run: songs before it are written. */
    resume?: { done?: number };
  },
  isCancelled: () => boolean,
  reportProgress: (progress: WorkerProgress) => void
): Promise<DeviceSyncResult> {
  const { device, songs, playlists } = payload;
  const service = new SyncService();

  console.log("[sync-trace] runDeviceSync: entered", {
    deviceId: device?.id,
    deviceType: device?.type,
    songs: songs?.length,
    playlists: playlists?.length,
    hasRootHandle: !!device?.rootHandle,
  });

  // A resumed run writes only the songs the checkpoint has not covered. The
  // summary then describes this run rather than the whole queue, which is what
  // the caller reports for a resumed sync.
  const done = Math.min(payload.resume?.done ?? 0, songs.length);
  const remaining = songs.slice(done);

  try {
    const summary = await service.sync(
      device,
      remaining,
      playlists,
      (completed, _total, outcome) => {
        if (isCancelled()) throw new SyncCanceled();

        const written = done + completed;

        console.log("[sync-trace] runDeviceSync: progress", {
          written,
          total: songs.length,
          status: outcome?.status,
        });

        reportProgress({
          index: written,
          total: songs.length,
          percent: songs.length === 0 ? 1 : written / songs.length,
          label: `Writing ${written} of ${songs.length}`,
          // Which song just finished and how, so the queue can tick it off.
          data: outcome,
          checkpoint: { done: written },
        });
      }
    );

    console.log("[sync-trace] runDeviceSync: sync returned", {
      added: summary.added.length,
      alreadyPresent: summary.alreadyPresent.length,
      skipped: summary.skipped.length,
      unverified: summary.unverified.length,
    });

    return { cancelled: false, summary };
  } catch (error) {
    console.error("[sync-trace] runDeviceSync: threw", error);
    // A cancelled run is a normal stop, not a failure: report it so the
    // caller can leave the queue in place instead of clearing it.
    if (error instanceof SyncCanceled) {
      return { cancelled: true };
    }
    throw error;
  }
}
