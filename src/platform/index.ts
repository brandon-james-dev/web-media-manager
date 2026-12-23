import { browserBindings } from "./browser";
import type { PlatformBindingOptions, PlatformBindings } from "./types";

/**
 * Platform bindings: which implementation set fills the core port slots.
 *
 * The app shell calls {@link registerPlatformBindings} once at module scope,
 * before any provider or component can reach core. It names no implementation
 * itself — the default is the browser set, and a desktop or server entry point
 * passes its own — so swapping runtimes never edits the shell.
 *
 * @example
 * ```ts
 * registerPlatformBindings({ plugins: true, themes: true });
 * ```
 * @example
 * ```ts
 * // A desktop entry point supplies its own set.
 * registerPlatformBindings({ plugins: true, themes: true }, tauriBindings);
 * ```
 *
 * @module
 */
export type { PlatformBindingOptions, PlatformBindings } from "./types";
export { browserBindings } from "./browser";

/**
 * Fills every core port slot from one platform's bindings.
 *
 * The store provider goes first: it satisfies `getStore()`, and the bindings
 * after it either read through that port or are independent of it. The two
 * module-owned bindings are skipped when their module is dropped, so nothing
 * binds a store no view can reach.
 *
 * @example
 * ```ts
 * registerPlatformBindings({
 *   plugins: isModuleEnabled("plugins"),
 *   themes: isModuleEnabled("themes"),
 * });
 * ```
 */
export function registerPlatformBindings(
  options: PlatformBindingOptions,
  bindings: PlatformBindings = browserBindings,
): void {
  bindings.registerStoreProvider();
  bindings.registerMetadataReader();
  bindings.registerSourceProvider();
  bindings.registerSourceStrategy();
  bindings.registerSecretStore();
  bindings.registerPreferenceStore();
  bindings.registerJobService();
  if (options.plugins) bindings.registerOAuthEnvironment();
  if (options.themes) bindings.registerThemeStoreProvider();
}
