/**
 * Lyrics lookup (core).
 *
 * Providers register in a registry port, so a built-in provider and an
 * installed plugin provider are searched and ranked the same way. The ranking
 * reads only provider-neutral result fields.
 *
 * @example
 * ```ts
 * const results = await searchLyrics("lrclib", { title, artist });
 * const ranked = rankLyricsResults(results ?? [], { title, artist });
 * ```
 */
export { createLyricsProviderRegistry } from "./createLyricsProviderRegistry";
export {
  getLyricsSettingsStore,
  setLyricsSettingsStoreProvider,
} from "./ports";
export type { LyricsSettings, LyricsSettingsStore } from "./ports";
export { rankLyricsResults } from "./rankLyricsResults";
export type { IRankedLyricsResult } from "./rankLyricsResults";
export { searchLyrics } from "./searchLyrics";
export {
  activePlacementAt,
  appendStaticLine,
  canPlaceAt,
  formatTimecode,
  formatTimestamp,
  isInsideWindow,
  mapPlacementsToLines,
  parseLrc,
  parseTimecode,
  placementWindow,
  serializeLrc,
  splitTimedLyrics,
  staticLines,
  syncPlacementsToLyrics,
  trimPlacementsAfterInsertion,
  validateSync,
} from "../lib";
export type { ILyricLine, ISyncIssue, SyncIssueReason } from "../lib";
export type { LyricsResult as ILyricsResult } from "@/core/contracts";
export { computeWaveformPeaks } from "@/lib/waveform";
export { registerBrowserLyricsSettingsStoreProvider } from "../lib/lyricsSettingsProvider";
