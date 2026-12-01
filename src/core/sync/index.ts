/**
 * Device sync: detection, the sync service and the prompt orchestrator.
 *
 * Client surface — a server has no attached devices. Kept transport-neutral so
 * a native app binding can supply its own transports.
 *
 * @example
 * ```ts
 * const orchestrator = new DevicePromptOrchestrator({ ... });
 * ```
 *
 * @module
 */
export {
  DevicePromptOrchestrator,
  DeviceScanner,
  SyncService,
} from "@/lib/sync";
export type { AddDeviceFn } from "@/lib/sync";
