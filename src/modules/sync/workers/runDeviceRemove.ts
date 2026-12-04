import { SyncService } from "@/modules/sync/core/SyncService";
import type { SyncDevice } from "@/modules/sync/models";
import type { WorkerProgress } from "@/workers/WorkerJob";

/** Thrown from the progress callback to stop a run that was cancelled. */
class RemoveCanceled extends Error {}

/** The worker job's result, read by the provider when the job completes. */
export interface DeviceRemoveResult {
  cancelled: boolean;
  /** Tracks the strategy actually deleted. */
  removed: number;
}

/**
 * Delete tracks from a device inside the worker pool.
 *
 * The device travels in the payload — its directory handle and USB ids are
 * structured-cloneable — so the worker opens the device itself. Progress is
 * reported per track, which is what lets the removal notification fill a bar
 * instead of jumping from zero to done.
 */
export async function runDeviceRemove(
  payload: {
    device: SyncDevice;
    trackIds: number[];
    /** Resume point from an interrupted run: tracks before it are deleted. */
    resume?: { done?: number };
  },
  isCancelled: () => boolean,
  reportProgress: (progress: WorkerProgress) => void
): Promise<DeviceRemoveResult> {
  const { device, trackIds } = payload;
  const service = new SyncService();

  console.log("[sync-trace] runDeviceRemove: entered", {
    deviceId: device?.id,
    deviceType: device?.type,
    trackIds: trackIds?.length,
    hasRootHandle: !!device?.rootHandle,
  });

  const done = Math.min(payload.resume?.done ?? 0, trackIds.length);
  const remaining = trackIds.slice(done);

  let removed = done;

  try {
    await service.removeTracks(device, remaining, (completed) => {
      if (isCancelled()) throw new RemoveCanceled();

      removed = done + completed;

      reportProgress({
        index: removed,
        total: trackIds.length,
        percent:
          trackIds.length === 0 ? 1 : removed / trackIds.length,
        label: `Removing ${removed} of ${trackIds.length}`,
        data: { deviceId: device.id },
        checkpoint: { done: removed },
      });
    });

    return { cancelled: false, removed };
  } catch (error) {
    console.error("[sync-trace] runDeviceRemove: threw", error);
    // A cancelled run is a normal stop: report what was already deleted.
    if (error instanceof RemoveCanceled) {
      return { cancelled: true, removed };
    }
    throw error;
  }
}

/** Re-exported so the strategy's cancel type stays local to this module. */
export { RemoveCanceled };
