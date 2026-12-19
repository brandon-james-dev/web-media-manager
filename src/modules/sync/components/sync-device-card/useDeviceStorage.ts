import { useMemo } from "react";
import { formatBytes } from "@/core/format";
import type { SyncDevice } from "@/modules/sync/models";
import { useSync } from "../../hooks/useSync";

/**
 * The device's storage figures: what it holds, what the sync queue would add,
 * and what is left. The pending segment is capped at the remaining space so an
 * oversized queue cannot overflow the bar.
 */
export function useDeviceStorage(device: SyncDevice) {
  const { usedBytes, capacityBytes } = device.storage ?? {};

  // Bytes waiting in the sync queue. Drawn as a pending segment on the
  // storage bar, so the queue's footprint on the device is visible before
  // anything is written.
  const { queuedSongs } = useSync();
  const queuedBytes = useMemo(
    () => queuedSongs.reduce((sum, song) => sum + (song.filesize ?? 0), 0),
    [queuedSongs]
  );

  const storage = useMemo(() => {
    if (usedBytes == null || capacityBytes == null || capacityBytes <= 0) {
      return null;
    }

    const usedPct = Math.min((usedBytes / capacityBytes) * 100, 100);
    const pendingPct = Math.min(
      (queuedBytes / capacityBytes) * 100,
      100 - usedPct
    );

    return {
      usedPct,
      pendingPct,
      freeBytes: Math.max(capacityBytes - usedBytes - queuedBytes, 0),
    };
  }, [usedBytes, capacityBytes, queuedBytes]);

  // Null when nothing was measured, rather than implying the device is empty.
  const storageLabel =
    usedBytes == null
      ? null
      : capacityBytes
        ? `${formatBytes(usedBytes)} of ${formatBytes(capacityBytes)} used`
        : `${formatBytes(usedBytes)} used`;

  return { usedBytes, capacityBytes, queuedBytes, storage, storageLabel };
}
