import { formatBytes } from "@/core/format";

/**
 * The storage bar: what the device holds, what the queue would add, and what
 * is left, with the same three figures spelled out underneath.
 */
export function DeviceStorageBar({
  usedBytes,
  queuedBytes,
  storage,
}: {
  usedBytes: number;
  queuedBytes: number;
  storage: { usedPct: number; pendingPct: number; freeBytes: number };
}) {
  return (
    <div className="space-y-1.5">
      <div
        className="flex h-3 w-full overflow-hidden rounded-full bg-muted"
        role="img"
        aria-label={`${formatBytes(usedBytes)} used, ${formatBytes(queuedBytes)} queued, ${formatBytes(storage.freeBytes)} free`}
      >
        <div
          className="h-full bg-accent transition-all duration-300"
          style={{ width: `${storage.usedPct}%` }}
        />

        {storage.pendingPct > 0 && (
          <div
            className="h-full bg-foreground transition-all duration-300"
            style={{ width: `${storage.pendingPct}%` }}
          />
        )}
      </div>

      <div className="flex flex-wrap justify-between gap-x-3 text-xs text-muted-foreground tabular-nums">
        <span>{formatBytes(usedBytes)} used</span>

        {queuedBytes > 0 && (
          <span className="text-foreground">
            {formatBytes(queuedBytes)} queued
          </span>
        )}

        <span>{formatBytes(storage.freeBytes)} free</span>
      </div>
    </div>
  );
}
