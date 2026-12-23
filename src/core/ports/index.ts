/**
 * Core ports.
 *
 * Portable interfaces the core domain functions depend on. Each is
 * implemented by a platform binding (browser, tauri, server) and wired in
 * during bootstrap. Keeping the core dependent only on these ports (and on
 * `./contracts`) is what lets it run on any platform.
 */
export { getStore, setStoreProvider } from "./store";
export type { CatalogStore } from "./catalog";
export { getMetadataReader, setMetadataReaderProvider } from "./metadataReader";
export { getTagWriter, setTagWriterProvider } from "./tagWriter";
export type { TagWriter } from "./tagWriter";
export type { IMetadataStore } from "./metadataStore";
export type { IMetadataWriteStrategy } from "./metadataWriter";
export { getSourcesStore, setSourcesProvider } from "./sources";
export type { MusicSourceRepository } from "./sources";
export { getPlaylistStore, setPlaylistStoreProvider } from "./playlists";
export type { PlaylistStore } from "./playlists";
export { getPlaylistWriteAdapter, setPlaylistWriteProvider } from "./playlists";
export type { PlaylistWriteAdapter } from "./playlists";
export {
  getPlaylistEventSink,
  setPlaylistEventSink,
} from "./playlistEvents";
export type { PlaylistEventSink } from "./playlistEvents";
export {
  getPlayHistoryStore,
  setPlayHistoryStoreProvider,
} from "./playHistory";
export type { PlayHistoryStore } from "./playHistory";
export type { PackageFileRecord, PackageFileStore } from "./packageFiles";
export {
  getLyricsProviderRegistry,
  setLyricsProviderRegistryProvider,
} from "./lyricsProviders";
export type {
  LyricsProviderRegistry,
  LyricsServiceFactory,
} from "./lyricsProviders";
export {
  getMetadataProviderRegistry,
  setMetadataProviderRegistryProvider,
} from "./metadataProviders";
export type {
  AlbumMetadataServiceFactory,
  MetadataProviderRegistry,
  MetadataServiceFactory,
} from "./metadataProviders";
export {
  getSyncServiceFactory,
  setSyncServiceFactory,
  type ISyncService,
} from "./syncService";
export {
  getSongBytesResolver,
  setSongBytesResolverProvider,
  type SongBytesResolver,
} from "./songBytes";
export {
  getSourceStrategy,
  setSourceStrategyProvider,
} from "./sourceStrategy";
export {
  getRecordStoreProvider,
  setRecordStoreProvider,
  type RecordStore,
  type RecordStoreProvider,
} from "./recordStore";
export {
  getSecretStore,
  setSecretStoreProvider,
  type SecretStore,
} from "./secrets";
export {
  getPreferenceStore,
  setPreferenceStoreProvider,
  type PreferenceStore,
} from "./preferences";