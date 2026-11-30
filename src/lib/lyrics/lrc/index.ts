export type { ILyricLine, ISyncIssue, SyncIssueReason } from "./types";
export { appendStaticLine, lineParts, pad, staticLines } from "./text";
export { parseLrc, splitTimedLyrics } from "./parse";
export {
  formatTimecode,
  formatTimestamp,
  parseTimecode,
  serializeLrc,
} from "./format";
export { validateSync } from "./validate";
export {
  activePlacementAt,
  canPlaceAt,
  isInsideWindow,
  mapPlacementsToLines,
  placementWindow,
} from "./placement";
export {
  syncPlacementsToLyrics,
  trimPlacementsAfterInsertion,
} from "./sync";
