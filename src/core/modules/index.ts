/**
 * Module registration: each module owns a namespace and registers its
 * contributions when the application starts.
 *
 * Adding a capability means adding a module and listing it at bootstrap — no
 * central switch table to edit, and nothing to keep in sync at runtime.
 *
 * @example
 * ```ts
 * const dispose = registerModules([themeWidgets, visualizers]);
 * import.meta.hot?.dispose(dispose);
 * ```
 * @example
 * ```ts
 * const widgets = createModuleSpace<ElementComponent>("themes.widgets");
 * widgets.register("SeekBar", ThemeSeekBar);
 * ```
 *
 * @module
 */
export { createModuleSpace } from "./space";
export { getModule, listModules, registerModules } from "./registry";
export type { AppModule, ModuleSpace } from "./types";
