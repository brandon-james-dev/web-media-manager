import type { Song } from "@/models/Song";
import type { IMetadataStore } from "@/core/ports";
import type { WmmMusicDb } from "./WmmMusicDb";
import type { DataChangedCallback } from "..";
import type { UpdateSpec } from "dexie";
import type { QueryOptions } from "@/kernel";
import type { DataSourceResult } from "@/kernel/repository/DataSourceResult";

/**
 * Tables that hold song data, and therefore the only ones a library clear
 * touches. Installed plugins, their files and settings, themes and jobs are
 * deliberately absent: they are app state, not library content.
 */
const SONG_DATA_TABLES = [
  "songs",
  "songArtwork",
  "songAnalysis",
  "offlineAudio",
  "sources",
  "playlists",
  "playHistory",
  "hiddenTracks",
] as const;

export class DexieMetadataStore implements IMetadataStore {
  private db: WmmMusicDb;

  private songAddedListeners = new Set<DataChangedCallback<Song>>();
  private songUpdatedListeners = new Set<DataChangedCallback<Song>>();
  private songDeletedListeners = new Set<DataChangedCallback<Song>>();
  private storeClearedListeners = new Set<() => void>();

  constructor(db: WmmMusicDb) {
    this.db = db;
  }

  onAdded(cb: DataChangedCallback<Song>) {
    this.songAddedListeners.add(cb);
    return () => this.songAddedListeners.delete(cb);
  }

  onUpdated(cb: DataChangedCallback<Song>) {
    this.songUpdatedListeners.add(cb);
    return () => this.songUpdatedListeners.delete(cb);
  }

  onDeleted(cb: DataChangedCallback<Song>) {
    this.songDeletedListeners.add(cb);
    return () => this.songDeletedListeners.delete(cb);
  }

  onStoreCleared(cb: () => void): () => void {
    this.storeClearedListeners.add(cb);
    return () => this.storeClearedListeners.delete(cb);
  }

  private emitAdded(song: Song) {
    for (const cb of this.songAddedListeners) cb(song);
  }

  private emitUpdated(song: Song) {
    for (const cb of this.songUpdatedListeners) cb(song);
  }

  private emitDeleted(song: Song) {
    for (const cb of this.songDeletedListeners) cb(song);
  }

  private emitStoreCleared() {
    for (const cb of this.storeClearedListeners) cb();
  }

  async get(id: string): Promise<Song | null> {
    const song = await this.db.songs.get(id);

    return song || null;
  }

  async filter(options: QueryOptions<Song>): Promise<DataSourceResult<Song>> {
    const { filter, sort, skip, page, includeHidden } = options;

    const table = this.db.songs;

    const total = await table.count();

    // Always go through array for case-insensitive sorting
    let array = await table.toArray();

    if (sort) {
      const { selector, desc, tieBreaker } = sort;

      if (typeof selector === "string") {
        array.sort((a, b) => {
          const av = String(a[selector]).localeCompare(String(b[selector]), undefined, {
            sensitivity: "accent",
          });

          if (av !== 0) return desc ? -av : av;
          return tieBreaker?.(a, b) ?? 0;
        });
      } else {
        array.sort((a, b) => {
          const av = String(selector(a)).localeCompare(String(selector(b)), undefined, {
            sensitivity: "accent",
          });

          if (av !== 0) return desc ? -av : av;
          return tieBreaker?.(a, b) ?? 0;
        });
      }
    }

    if (filter) {
      array = array.filter(filter);
    }

    // A hidden song is out of the library as far as any list is concerned, so
    // the query drops it here rather than leaving each view to remember. The
    // ids are read per call so a hide lands on the next query without a cache
    // to invalidate; `includeHidden` is the one opt-in.
    if (!includeHidden) {
      const hidden = new Set(await this.db.hiddenTracks.toCollection().primaryKeys());

      if (hidden.size > 0) {
        array = array.filter((song) => !hidden.has(song.id));
      }
    }

    const filteredCount = array.length;

    const start = skip ?? 0;
    const data = array.slice(start);

    return {
      data,
      total,
      filteredCount,
      page,
      skip,
    };
  }

  async getAll(): Promise<Song[]> {
    return await this.db.songs.toArray();
  }

  async save(id: string, updated: Song): Promise<Song> {
    const existing = await this.db.songs.get(id);

    // Artwork lives in the artwork store, so the song row never keeps it.
    // Copy instead of clearing the caller's object: `applySongEdits` returns
    // that same object and the thumbnail job rebuilds artwork from its
    // `pictures`, so mutating it here left the job with nothing to rebuild and
    // a new cover never reached the artwork store.
    const row: Song = { ...updated, pictures: undefined };

    await this.db.songs.put(row, id);

    if (existing) {
      this.emitUpdated(row);
    } else {
      this.emitAdded(row);
    }

    return row;
  }

  async delete(id: string): Promise<void> {
    const existing = await this.db.songs.get(id);
    if (!existing) return;

    await this.db.songs.delete(id);
    this.emitDeleted(existing);
  }

  async batchDelete(ids: string[]): Promise<void> {
    const songs = await this.db.songs.bulkGet(ids);

    for (const song of songs.filter((s) => s != undefined)) {
      const artwork = await this.db.songArtwork.filter((art) => art.songId == song.id).toArray();
      await this.db.songArtwork.bulkDelete(artwork.map((a) => a.id!));
    }

    await this.db.songs.bulkDelete(ids);

    for (const song of songs) {
      if (song) this.emitDeleted(song);
    }
  }

  async batchUpdate(items: { id: string; updated: Song }[]): Promise<void> {
    const updates = items.map(({ id, updated }) => {
      const changes: UpdateSpec<Song> = { ...updated };

      return {
        key: id,
        changes,
      };
    });

    await this.db.songs.bulkUpdate(updates);

    for (const { updated } of items) {
      this.emitUpdated(updated);
    }
  }

  async clearStore(): Promise<void> {
    // Only song data is cleared. The database also holds installed plugins,
    // their files and settings, themes and jobs, and clearing those would
    // uninstall every plugin and theme along with the library.
    for (const name of SONG_DATA_TABLES) {
      await this.db.table(name).clear();
    }

    // Import jobs describe songs that no longer exist, so they go with the
    // library. Other job kinds (thumbnail, sync, offline) are left alone.
    await this.db.jobs.where("type").equals("Bulk Import").delete();

    this.emitStoreCleared();
  }
}
