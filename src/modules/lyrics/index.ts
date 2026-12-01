/**
 * Lyrics: parsing, LRC timing, waveform peaks, the lyrics dialogs and the
 * provider hook that lists the installed lyrics providers.
 *
 * This is the module's only public API. Code outside imports
 * `@/modules/lyrics` and nothing deeper.
 *
 * @example
 * ```tsx
 * import { LyricsDialog, useLyricsProviders } from "@/modules/lyrics";
 * ```
 *
 * @module
 */
export * from "./core";
export * from "./lib";

export { LyricsDialog } from "./components/lyrics-dialog/LyricsDialog";
export { LyricsSearchDialog } from "./components/lyrics-search-dialog/LyricsSearchDialog";
export { SyncedLyricsEditorDialog } from "./components/synced-lyrics-editor/SyncedLyricsEditorDialog";
export { SyncedLyricsView } from "./components/lyrics-view/SyncedLyricsView";
export { WaveformScrubber } from "./components/waveform-scrubber/WaveformScrubber";

export { useLyricsProviders } from "./hooks/useLyricsProviders";
