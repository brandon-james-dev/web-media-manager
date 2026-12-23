import {
  setPlayHistoryStoreProvider,
  setPlaylistEventSink,
  setPlaylistStoreProvider,
  setPlaylistWriteProvider,
  setRecordStoreProvider,
  setStoreProvider,
  type CatalogStore,
} from "@/core/ports";
import { getMetadataStore } from "../initMetadataStore";
import { setSongArtworkStore } from "../songArtworkStore";
import { DexieSongArtworkStore } from "../dexie/DexieSongArtworkStore";
import { DexiePlaylistStore } from "../dexie/DexiePlaylistStore";
import { DexiePlayHistoryStore } from "../dexie/DexiePlayHistoryStore";
import { createDexieRecordStoreProvider } from "../dexie/DexieRecordStore";
import { LocalPlaylistWriteAdapter } from "../playlists/LocalPlaylistWriteAdapter";
import { createBusPlaylistEventSink } from "./playlistEventSink";

/**
 * Browser store provider.
 *
 * Binds the core's catalog port to the browser persistence implementation
 * (Dexie + FileSystem via CombinedMetadataStore). Called during app
 * bootstrap so core domain functions get the concrete browser store behind
 * the portable port. `getMetadataStore()` lazily constructs the idempotent
 * CombinedMetadataStore singleton, which satisfies the CatalogStore port.
 *
 * Playlist writes are source-aware: a local source writes a serialized
 * `.m3u` to its root via `LocalPlaylistWriteAdapter` (the Dexie playlist
 * table remains the app's index of playlists).
 */
export function registerBrowserStoreProvider(): void {
  setSongArtworkStore(new DexieSongArtworkStore());
  setStoreProvider(() => getMetadataStore() as CatalogStore);
  setPlaylistStoreProvider(() => new DexiePlaylistStore());
  setPlaylistWriteProvider(() => new LocalPlaylistWriteAdapter());
  setPlaylistEventSink(createBusPlaylistEventSink());
  setPlayHistoryStoreProvider(() => new DexiePlayHistoryStore());
  setRecordStoreProvider(() => createDexieRecordStoreProvider());
}
