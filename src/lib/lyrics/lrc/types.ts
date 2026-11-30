/**
 * LRC (timed lyrics) text model.
 *
 * The synced lyrics field stores plain LRC: one `[mm:ss.xx] text` line per
 * placement. Keeping the stored form as LRC means a value read from a
 * provider, a file, or this editor is the same string, and the now-playing
 * view can parse it without a second representation.
 */

/** One timed lyric placement. */
export interface ILyricLine {
  /** Start time in milliseconds. */
  timeMs: number;
  /** The lyric text placed at that time. */
  text: string;
}

/** Why a timed line does not line up with the static lyrics. */
export type SyncIssueReason = "missing" | "out-of-order";

/** A timed line that the static lyrics cannot account for. */
export interface ISyncIssue {
  /** Index into the timed line list. */
  lineIndex: number;
  text: string;
  reason: SyncIssueReason;
}
