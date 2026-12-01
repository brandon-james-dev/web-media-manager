export { getMetadataStore } from "@/lib/persistence/file";
export { getShortcuts, type Shortcut } from "./keyboard-shortcuts";
export { handleKey } from "./keyboard-shortcuts";
export {
  addPersistedStoreDirectory,
  clearDb,
  initMetadataStore,
} from "@/lib/persistence";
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
export { lookupMetadataOnline } from "@/core/searching/online/lookupMetadataOnline";
export { searchLyrics } from "./lyrics-providers";
