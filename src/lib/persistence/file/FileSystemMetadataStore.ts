import type { Song, MusicSource } from "@/models";
import type { IMetadataStore } from "@/core/ports";
import type { MetadataRating } from "@/kernel/metadata/Metadata";
import { TagLibMetadataWriter } from "../../metadata/writer";
import type { DataChangedCallback, IRepository } from "..";
import type { QueryOptions } from "../QueryOptions";
import {
  isLocalSource,
  resolveLocalSongFolder,
} from "@/core/contracts/sources";
import type { DataSourceResult } from "@/kernel/repository/DataSourceResult";

export class FileSystemMetadataStore implements IMetadataStore {
  private backingStore?: IMetadataStore;
  private sources: IRepository<MusicSource>;
  private fileHandles = new Map<string, FileSystemFileHandle>();

  private songAddedListeners = new Set<DataChangedCallback<Song>>();
  private songUpdatedListeners = new Set<DataChangedCallback<Song>>();
  private songDeletedListeners = new Set<DataChangedCallback<Song>>();
  private storeClearedListeners = new Set<() => void>();

  private sourceAddedListeners = new Set<DataChangedCallback<MusicSource>>();
  private sourceDeletedListeners = new Set<DataChangedCallback<MusicSource>>();

  constructor(sources: IRepository<MusicSource>) {
    this.sources = sources;
  }

  /**
   * Sets a store that is used so that every file action is accompanied with an reference.
   * @param backingStore Optional backing store to use when not using persistence
   */
  setBackingStore(backingStore: IMetadataStore | undefined) {
    this.backingStore = backingStore;

    this.backingStore?.onAdded((song) => this.emitAdded(song));
    this.backingStore?.onUpdated((song) => this.emitUpdated(song));
    this.backingStore?.onDeleted((song) => this.emitDeleted(song));
    this.backingStore?.onStoreCleared(() => this.emitStoreCleared());

    this.sources.onAdded((dir) => this.emitSourceAdded(dir));
    this.sources.onDeleted((dir) => this.emitSourceDeleted(dir));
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

  onSourceAdded(cb: DataChangedCallback<MusicSource>) {
    this.sourceAddedListeners.add(cb);
    return () => this.sourceAddedListeners.delete(cb);
  }

  onSourceDeleted(cb: DataChangedCallback<MusicSource>) {
    this.sourceDeletedListeners.add(cb);
    return () => this.sourceDeletedListeners.delete(cb);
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

  private emitSourceAdded(directory: MusicSource) {
    for (const cb of this.sourceAddedListeners) cb(directory);
  }

  private emitSourceDeleted(directory: MusicSource) {
    for (const cb of this.sourceDeletedListeners) cb(directory);
  }

  async addSource(directory: MusicSource): Promise<MusicSource> {
    if (!directory.id) {
      throw new Error("addSource requires a source with an id");
    }
    await this.sources.save(directory.id, directory);
    return directory;
  }

  async deleteSource(id: string): Promise<void> {
    const songsInDirectory = await this.backingStore?.filter({
      filter: (s) => s.sourceId == id,
    });
    await this.backingStore?.batchDelete(
      songsInDirectory?.data?.map((s) => s.id) ?? []
    );
    await this.sources.delete(id);
  }

  async saveSource(updated: MusicSource): Promise<void> {
    await this.sources.save(updated.id, updated);
  }

  async getSources(): Promise<MusicSource[]> {
    const sources = await this.sources.getAll();

    return sources;
  }

  setFileHandle(id: string, handle: FileSystemFileHandle): void {
    this.fileHandles.set(id, handle);
  }

  async getFileHandle(id: string): Promise<FileSystemFileHandle | undefined> {
    let existingFileHandle = this.fileHandles.get(id);
    const existingSong = await this.backingStore?.get(id);

    if (!existingFileHandle && existingSong) {
      try {
        const dir = await this.sources?.get(existingSong.sourceId.toString());

        // Remote (e.g. subsonic) songs have no local file handle — treat as
        // "no handle" instead of an error.
        if (!dir || !isLocalSource(dir)) return undefined;

        const { folder, path } = resolveLocalSongFolder(
          dir,
          existingSong.relativePath
        );

        // A persisted source keeps only the folder's name, so after a reload
        // `folder` is a plain `{ name }` until the user re-picks the directory
        // in the source picker. That is the normal state, not a failure: there
        // is simply no handle to read the file through yet.
        if (typeof folder?.getDirectoryHandle !== "function") return undefined;

        const parts = path.split("/").filter(Boolean);
        let directoryHandle = folder;

        for (let i = 0; i < parts.length - 1; i++) {
          directoryHandle = await directoryHandle.getDirectoryHandle(parts[i]);
        }

        const fileHandle = await directoryHandle.getFileHandle(parts.at(-1)!);

        this.setFileHandle(id, fileHandle);
        existingFileHandle = fileHandle;
      } catch {
        // The file or one of its folders is gone (moved, renamed, deleted).
        // Callers treat a missing handle as "not on disk"; nothing to report.
        return undefined;
      }
    }

    return existingFileHandle;
  }

  /**
   * Write the song to the file system only if it was loaded before
   * @param id The song id
   * @param song The song data
   * @returns The saved song
   */
  async save(id: string, song: Song): Promise<Song> {
    let existingFileHandle = await this.getFileHandle(id);
    const existingSong = await this.backingStore?.get(id);

    const isNew = existingSong == undefined;

    if (!isNew && existingFileHandle) {
      const file = await existingFileHandle.getFile();

      const writer = new TagLibMetadataWriter();
      const updatedBytes = await writer.writeTags(file, song);

      const writable = await existingFileHandle.createWritable();
      await writable.write(updatedBytes.slice().buffer);
      await writable.close();
    }

    return song;
  }

  /**
   * Replace the ratings embedded in a song's file. Returns false when the song
   * has no local file (remote source, or the file cannot be found).
   */
  async writeRatings(id: string, ratings: MetadataRating[]): Promise<boolean> {
    const handle = await this.getFileHandle(id);
    if (!handle) return false;

    const file = await handle.getFile();
    const bytes = await new TagLibMetadataWriter().writeRatings(file, ratings);

    const writable = await handle.createWritable();
    await writable.write(bytes.slice().buffer);
    await writable.close();
    return true;
  }

  async batchUpdate(items: { id: string; updated: Song }[]): Promise<void> {
    if (!this.backingStore) return;

    await this.backingStore.batchUpdate(items);

    for (const { updated } of items) {
      this.emitUpdated(updated);
    }
  }

  /**
   * Rather than read through every file in the directory, just return backing store's entry
   * @param id The song's id
   * @returns A song from the store
   */
  async get(id: string): Promise<Song | null> {
    return (await this.backingStore?.get(id)) ?? null;
  }

  filter(options: QueryOptions<Song>): Promise<DataSourceResult<Song>> {
    if (!this.backingStore)
      return Promise.resolve({ data: [], total: 0, filteredCount: 0 });
    return this.backingStore.filter(options);
  }

  /**
   * Rather than read through every file in the directory, just return backing store's list
   * @param id The song's id
   * @returns A song list from the store
   */
  async getAll(): Promise<Song[]> {
    return (await this.backingStore?.getAll()) ?? [];
  }

  /**
   * Remove the file reference
   * @param id The file's id
   * @returns A promise
   */
  async delete(id: string): Promise<void> {
    const song = await this.backingStore?.get(id);
    if (!song) return;

    this.fileHandles.delete(id);
    await this.backingStore?.delete(id);
  }

  async batchDelete(ids: string[]): Promise<void> {
    if (!this.backingStore) return;

    const existing = await this.backingStore.filter({
      filter: (s) => ids.includes(s.id),
    });

    await this.backingStore.batchDelete(ids);

    for (const id of ids) {
      this.fileHandles.delete(id);
    }

    // Emit events
    for (const song of existing.data) {
      this.emitDeleted(song);
    }
  }

  /**
   * Delete all references
   * @returns A promise
   */
  clearStore(): Promise<void> {
    this.fileHandles.clear();
    return Promise.resolve();
  }
}
