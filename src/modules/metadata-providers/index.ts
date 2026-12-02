/**
 * Metadata providers: online album and song lookups.
 *
 * A module because every provider is tied to an online source — MusicBrainz,
 * iTunes, or an installed plugin. The shared contracts and the lookup
 * orchestration stay in `@/core/searching/online`, so core never depends on
 * this module; only the concrete services live here.
 *
 * @example
 * ```ts
 * import { registerBuiltinMetadataProviders } from "@/modules/metadata-providers";
 * ```
 *
 * @module
 */
export * from "./core";
