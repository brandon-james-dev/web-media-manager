export { getMetadataStore } from "@/modules/persistence/lib/file";
export { getShortcuts, type Shortcut } from "./keyboard-shortcuts";
export { handleKey } from "./keyboard-shortcuts";
export {
  addPersistedStoreDirectory,
  clearDb,
  initMetadataStore,
} from "@/modules/persistence/lib";
export {
  applySongEdits,
  createCombinedWriteStrategy,
  getArtworkForSong,
  getPicturesForSong,
  getPicturesForSongOfType,
  importSongs,
  loadSongMetadata,
  readSongFile,
  readSongFiles,
  renameFile,
  resizeBitmap,
  ThumbnailSize,
} from "./metadata";
export { lookupMetadataOnline } from "./metadata-providers";
export { searchLyrics } from "./lyrics-providers";
