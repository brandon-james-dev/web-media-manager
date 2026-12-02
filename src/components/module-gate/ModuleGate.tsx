import type { ReactNode } from "react";
import { isModuleEnabled, type ModuleId } from "@/modules/registry";

/**
 * Renders its children only while the named module is listed in
 * `APP_MODULES`.
 *
 * Commenting a module out of that list drops its boot registration, but its
 * components are still imported by the app, so they would keep rendering. This
 * gate is what makes the list entry a real feature switch: a disabled module
 * contributes no UI, no dialogs and no settings section.
 *
 * @example
 * ```tsx
 * <ModuleGate module="lyrics">
 *   <LyricsSettings />
 * </ModuleGate>
 * ```
 *
 * @example
 * ```tsx
 * <ModuleGate module="sync" fallback={<p>Sync is off</p>}>
 *   <SyncQueue />
 * </ModuleGate>
 * ```
 */
export function ModuleGate({
  module,
  children,
  fallback = null,
}: {
  module: ModuleId;
  children: ReactNode;
  fallback?: ReactNode;
}) {
  if (!isModuleEnabled(module)) return <>{fallback}</>;
  return <>{children}</>;
}
