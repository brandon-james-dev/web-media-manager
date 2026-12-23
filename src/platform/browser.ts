import { registerBrowserJobService } from "@/lib/background-jobs/jobServiceProvider";
import { registerBrowserMetadataReader } from "@/lib/metadata/reader/browserMetadataReader";
import { registerBrowserSourceProvider } from "@/lib/persistence/browser/sourcesProvider";
import { registerBrowserStoreProvider } from "@/lib/persistence/browser/storeProvider";
import { registerBrowserOAuthEnvironment } from "@/lib/plugins/browserOAuthEnvironment";
import { allMusicSourceStrategies } from "@/lib/sources";
import { createEncryptedSecretStore } from "@/lib/secrets/encryptedSecretStore";
import { browserPreferenceStore } from "@/lib/persistence/browser/preferenceStore";
import {
  setPreferenceStoreProvider,
  setSecretStoreProvider,
  setSourceStrategyProvider,
} from "@/core/ports";
import { registerBrowserThemeStoreProvider } from "@/modules/themes/lib/store/themeStoreProvider";
import type { PlatformBindings } from "./types";

/**
 * Fills the source-strategy port from the registered source strategies, so the
 * offline module can read a song's bytes without importing `@/lib/sources`.
 */
function registerBrowserSourceStrategy(): void {
  setSourceStrategyProvider(
    (kind) =>
      allMusicSourceStrategies.find((strategy) => strategy.kind === kind)
        ?.resolveSongBytes
  );
}

/**
 * Fills the secret-store port with the encrypted browser store, so a source or
 * plugin reads its credentials without importing `@/lib/secrets`.
 */
function registerBrowserSecretStore(): void {
  setSecretStoreProvider(createEncryptedSecretStore);
}

/**
 * Fills the preference-store port with the `localStorage`-backed store, so a
 * language tag or a dismissed prompt reads without importing `@/lib`.
 */
function registerBrowserPreferenceStore(): void {
  setPreferenceStoreProvider(() => browserPreferenceStore);
}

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
  registerSourceStrategy: registerBrowserSourceStrategy,
  registerSecretStore: registerBrowserSecretStore,
  registerPreferenceStore: registerBrowserPreferenceStore,
  registerJobService: registerBrowserJobService,
  registerOAuthEnvironment: registerBrowserOAuthEnvironment,
  registerThemeStoreProvider: registerBrowserThemeStoreProvider,
};
