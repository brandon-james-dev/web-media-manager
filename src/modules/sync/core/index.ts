/**
 * Device sync: detection, the sync service and the prompt orchestrator.
 *
 * Each public method has its own file here, so a developer browsing `core/`
 * finds every command without reading `lib/`. Client surface — a server has no
 * attached devices. Kept transport-neutral so a native app binding can supply
 * its own transports.
 *
 * @example
 * ```ts
 * const orchestrator = new DevicePromptOrchestrator({ ... });
 * ```
 *
 * @module
 */
export { DevicePromptOrchestrator } from "./DevicePromptOrchestrator";
export type { AddDeviceFn } from "./DevicePromptOrchestrator";
export { DeviceScanner } from "./DeviceScanner";
export { SyncService } from "./SyncService";
