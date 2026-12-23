/**
 * The set of port bindings one platform supplies at boot.
 *
 * Every member fills a slot declared in `@/core/ports`, so the core domain
 * functions never learn which runtime they are running on. A platform supplies
 * one object; swapping runtimes means supplying a different one.
 *
 * @example
 * ```ts
 * const bindings: PlatformBindings = {
 *   registerStoreProvider: registerBrowserStoreProvider,
 *   // …
 * };
 * ```
 */
export interface PlatformBindings {
  /** Catalog, playlist, play-history and artwork stores. */
  registerStoreProvider(): void;
  /** Tag reading through the metadata-reader port. */
  registerMetadataReader(): void;
  /** The configured music-source repository. */
  registerSourceProvider(): void;
  /** The per-kind byte reader behind the source-strategy port. */
  registerSourceStrategy(): void;
  /** The namespaced secret storage behind the secret-store port. */
  registerSecretStore(): void;
  /** The small string preferences behind the preference-store port. */
  registerPreferenceStore(): void;
  /** The background job service. */
  registerJobService(): void;
  /** The OAuth environment used by plugin sign-in. */
  registerOAuthEnvironment(): void;
  /** The installed-theme store. */
  registerThemeStoreProvider(): void;
}

/**
 * Which module-owned bindings to register.
 *
 * The app shell decides these from `isModuleEnabled`, so a dropped module
 * never binds a store nothing can reach.
 *
 * @example
 * ```ts
 * registerPlatformBindings({ plugins: false, themes: true });
 * ```
 */
export interface PlatformBindingOptions {
  plugins: boolean;
  themes: boolean;
}
