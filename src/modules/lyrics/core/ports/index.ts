/**
 * Lyrics module ports.
 *
 * A port lives here when only this module uses it. Ports that core or several
 * modules need stay in `@/core/ports`.
 *
 * @example
 * ```ts
 * const { applicationId } = await getLyricsSettingsStore().getSettings();
 * ```
 *
 * @module
 */
export {
  getLyricsSettingsStore,
  setLyricsSettingsStoreProvider,
} from "./lyrics";
export type { LyricsSettings, LyricsSettingsStore } from "./lyrics";
