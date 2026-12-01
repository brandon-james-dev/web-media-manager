/**
 * Dexie row types the schema owns but no single feature does.
 *
 * The schema module (`WmmMusicDb`) declares a table per record type, so the
 * types live here rather than in the feature that reads them. A feature module
 * imports the type from `@/core/contracts` and the schema imports it from the
 * same place, which keeps the schema from depending on a feature.
 *
 * @example
 * ```ts
 * const row: HiddenTrackRecord = { songId, sourceId, hiddenAt: Date.now() };
 * ```
 *
 * @module
 */

/**
 * One hidden song, keyed by the app's song id.
 *
 * Kept in Dexie rather than on the song record so hiding never rewrites the
 * library: a re-import or a tag edit leaves the entry alone, and a source's
 * entries can be dropped in one indexed delete. The source id is stored
 * alongside so that delete needs no song lookup.
 */
export interface HiddenTrackRecord {
  /** The app song id — a song is hidden at most once. */
  songId: string;
  /** The source the song came from, so a source's entries can be dropped. */
  sourceId: string;
  /** When the song was hidden (epoch ms). */
  hiddenAt: number;
}

/**
 * One cached song's audio, keyed by the app's song id.
 *
 * Stored in Dexie rather than the file system so it survives a reload and is
 * readable from a web worker: a sync job runs off the main thread, where the
 * source's credentials (localStorage-backed) are out of reach, but IndexedDB
 * is not.
 */
export interface OfflineAudioRecord {
  /** The app song id — one cached copy per song. */
  songId: string;
  /** The source the bytes came from, so a source's cache can be dropped. */
  sourceId: string;
  /** The audio bytes. */
  bytes: ArrayBuffer;
  /** Byte length, kept alongside so listings need not read `bytes`. */
  size: number;
  /** MIME type reported by the source, when it gave one. */
  mimeType?: string;
  /** When the bytes were cached (epoch ms). */
  cachedAt: number;
}

/**
 * One installed theme's stored columns.
 *
 * The schema owns the `themes` table, so the row shape lives here rather than
 * in `core/themes`: the schema must not depend on a feature. The compiled IR
 * and the validated manifest are stored as opaque payloads — persistence only
 * round-trips them, and `DexieThemeStore` narrows them back to `InstalledTheme`
 * on read.
 */
export interface ThemeRow {
  /** The theme id — one row per installed theme. */
  id: string;
  /** Display name from the manifest. */
  name: string;
  /** Manifest version string. */
  version: string;
  /** The validated manifest, stored as-is. */
  manifest: unknown;
  /** The compiled theme IR, stored as-is. */
  ir: unknown;
  /** When the theme was installed (epoch ms). */
  installedAt: number;
}
