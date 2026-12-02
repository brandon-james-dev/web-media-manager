/**
 * Public UI contracts: the state a view reads without owning it.
 *
 * @example
 * ```xml
 * <Button command="wmm.ui.openNowPlaying" labelKey="playback.nowPlaying" />
 * ```
 * @example
 * ```ts
 * import type { NowPlayingUiState } from "@/core/ui";
 * const open: NowPlayingUiState["nowPlayingOpen"] = false;
 * ```
 *
 * @module
 */
export type { NowPlayingUiState, NowPlayingUiStore } from "./nowPlayingUi";
export { ALPHABET_LETTERS } from "./alphabet";
export {
  alphabetForLocale,
  buildAlphabet,
  buildLetterIndex,
  firstLetter,
  letterForPosition,
  scrollListToIndex,
} from "./alphabet";
export {
  getShortcuts,
  handleKey,
  usesCommandMeta,
} from "@/lib/keyboard-shortcuts";
export type { Shortcut } from "@/lib/keyboard-shortcuts";
export { registerDefaultShortcuts } from "./registerDefaultShortcuts";
export { installTvNavigation } from "./installTvNavigation";
export {
  safeStorageGet,
  safeStorageSet,
} from "@/lib/persistence/browser/safeStorage";
export {
  loadSongTableColumns,
  saveSongTableColumns,
} from "@/lib/song-table";
export { isHostedShell } from "@/lib/tv/detectTv";
export { hideTracks, unhideTracks } from "@/lib/hidden-songs";
