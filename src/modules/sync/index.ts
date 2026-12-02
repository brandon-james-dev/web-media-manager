/**
 * Device sync: detection, the sync service, the prompt orchestrator, the sync
 * UI and the React bindings that expose them.
 *
 * This is the module's only public API. Code outside imports
 * `@/modules/sync` and nothing deeper.
 *
 * @example
 * ```tsx
 * import { SyncProvider, useSync } from "@/modules/sync";
 * ```
 *
 * @module
 */
export {
  DevicePromptOrchestrator,
  DeviceScanner,
  SyncService,
} from "./core";
export type { AddDeviceFn } from "./core";

export * from "./models";

export * from "./components";

export { SyncContext, useDeviceSourceIds, useSync, useSyncUiVisible } from "./hooks/useSync";
export type { SyncContextValue } from "./hooks/useSync";

export { SyncProvider } from "./providers/SyncProvider";
