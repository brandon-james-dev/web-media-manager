import Dexie, { type Table } from "dexie";

import type { PersistedJob } from "@/core/jobs";
import type { PackageFileRecord } from "@/core/ports/packageFiles";
import type {
  HiddenTrackRecord,
  OfflineAudioRecord,
  SongAnalysis,
} from "@/core/contracts";
import type { ThemeRow } from "@/core/contracts";
import type {
  InstalledPlugin,
  PluginSettingsRecord,
} from "@/core/plugins/contracts";
import type {
  MusicSource,
  PlayHistoryEntry,
  Playlist,
  Song,
  SongArtwork,
} from "@/models";
import { getRegisteredDbTables, markDbOpened } from "./dbTables";

let db: WmmMusicDb | null = null;

/**
 * The tables the application itself owns. A module adds its own through
 * `registerDbTables` (declared in its manifest), so this record stays the
 * app-level schema and never grows a feature's table.
 */
const CORE_TABLES: Record<string, string> = {
  sources: `
        id,
        kind,
        name,
        createdAt
      `,

  songs: `
        id,
        title,
        album,
        artist,
        genre,
        year,
        track,
        titleNorm,
        artistNorm,
        albumNorm,
        albumArtistNorm,
        genreNorm
      `,

  songArtwork: `
        ++id,
        songId,
        artworkType
      `,

  playlists: `
        id,
        name,
        createdAt,
        updatedAt
      `,

  jobs: `
        id,
        type,
        ownerId,
        updatedAt
      `,

  playHistory: `
        id,
        songId,
        playedAt
      `,

  plugins: `
        id,
        name,
        runtime,
        kind,
        installedAt
      `,

  pluginFiles: `
        ++id,
        ownerId,
        [ownerId+path],
        path
      `,

  songAnalysis: `
        songId,
        createdAt
      `,

  pluginSettings: `
        pluginId,
        updatedAt
      `,

  offlineAudio: `
        songId,
        sourceId,
        cachedAt
      `,

  hiddenTracks: `
        songId,
        sourceId,
        hiddenAt
      `,

  themes: `
        id,
        name,
        installedAt
      `,

  themeFiles: `
        ++id,
        ownerId,
        [ownerId+path],
        path
      `,

  themeSettings: `
        key
      `,

  appSettings: `
        key
      `,
};

/**
 * The app's on-device music database (Dexie): one table per repository.
 * The `sources` table holds music sources ("on device" today; subsonic /
 * server kinds are added as discriminated `kind` members later).
 *
 * Dev note: the app is unreleased, so the schema stays at version 1 and is
 * edited in place; delete the `wmm.music` database to pick up a change. Start
 * adding versions and upgrades once the app ships.
 */
export class WmmMusicDb extends Dexie {
  sources!: Table<MusicSource, string>;
  songs!: Table<Song, string>;
  songArtwork!: Table<SongArtwork, number>;
  playlists!: Table<Playlist, string>;
  jobs!: Table<PersistedJob, string>;
  playHistory!: Table<PlayHistoryEntry, string>;
  plugins!: Table<InstalledPlugin, string>;
  pluginFiles!: Table<PackageFileRecord, number>;
  songAnalysis!: Table<SongAnalysis, string>;
  pluginSettings!: Table<PluginSettingsRecord, string>;
  offlineAudio!: Table<OfflineAudioRecord, string>;
  hiddenTracks!: Table<HiddenTrackRecord, string>;
  themes!: Table<ThemeRow, string>;
  themeFiles!: Table<PackageFileRecord, number>;
  themeSettings!: Table<{ key: string; value: string }, string>;
  appSettings!: Table<{ key: string; value: string }, string>;

  constructor() {
    super("wmm.music");

    // Core tables plus whatever modules registered before the database opened.
    // A module table name that collides with a core table keeps the core spec.
    const moduleTables = Object.fromEntries(getRegisteredDbTables());

    this.version(1).stores({
      ...CORE_TABLES,
      ...moduleTables,
    });

    markDbOpened();
  }
}

export function getWmmMusicDb(): WmmMusicDb {
  if (db) {
    return db;
  }

  db = new WmmMusicDb();

  return db;
}
