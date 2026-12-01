/**
 * Persistence module: the Dexie schema, the browser and file stores, and the
 * providers that bind the core's ports to them.
 *
 * This file is the module's only public API. Code outside the module imports
 * from `@/modules/persistence` and nothing deeper, so the surface a component
 * may reach is exactly what is listed here.
 *
 * The module owns `lib/` — the same folder name as the root of `src`.
 *
 * @example
 * ```ts
 * import { registerBrowserStoreProvider } from "@/modules/persistence";
 * ```
 * @example
 * ```ts
 * import type { IRepository } from "@/modules/persistence";
 * ```
 *
 * @module
 */
export * from "./lib";
export { getWmmMusicDb, WmmMusicDb } from "./lib/dexie/WmmMusicDb";
export { registerBrowserStoreProvider } from "./lib/browser/storeProvider";
export { registerBrowserSourceProvider } from "./lib/browser/sourcesProvider";
export { registerBrowserVisualizerStoreProvider } from "./lib/browser/visualizerStoreProvider";
export { registerBrowserThemeStoreProvider } from "./lib/browser/themeStoreProvider";
export { registerBrowserLyricsSettingsStoreProvider } from "./lib/browser/lyricsSettingsProvider";
