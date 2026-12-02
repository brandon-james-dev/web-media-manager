import { registerBrowserJobService } from "@/lib/background-jobs/jobServiceProvider";
import { registerBrowserMetadataReader } from "@/lib/metadata/reader/browserMetadataReader";
import { registerBrowserSourceProvider } from "@/lib/persistence/browser/sourcesProvider";
import { registerBrowserStoreProvider } from "@/lib/persistence/browser/storeProvider";
import { registerBrowserOAuthEnvironment } from "@/lib/plugins/browserOAuthEnvironment";
import { registerBrowserThemeStoreProvider } from "@/modules/themes/lib/store/themeStoreProvider";
import type { PlatformBindings } from "./types";

/**
 * The browser implementation set: Dexie and File System Access for
 * persistence, taglib-wasm for tags, the web worker pool for jobs.
 *
 * This is the only module that names the `registerBrowser*` bindings, so a
 * desktop or server shell adds a sibling file and leaves this one alone.
 *
 * @example
 * ```ts
 * registerPlatformBindings({ plugins: true, themes: true });
 * ```
 */
export const browserBindings: PlatformBindings = {
  registerStoreProvider: registerBrowserStoreProvider,
  registerMetadataReader: registerBrowserMetadataReader,
  registerSourceProvider: registerBrowserSourceProvider,
  registerJobService: registerBrowserJobService,
  registerOAuthEnvironment: registerBrowserOAuthEnvironment,
  registerThemeStoreProvider: registerBrowserThemeStoreProvider,
};
