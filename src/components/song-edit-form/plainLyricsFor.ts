import type { ILyricsResult } from "@/modules/lyrics/core";
import { splitTimedLyrics } from "@/modules/lyrics/core";

/**
 * Static lyrics that agree with a timed result.
 *
 * The LRC is authoritative whenever it exists: taking the plain text from a
 * separate provider field lets the two drift apart, and the timed editor then
 * rejects every placement whose text the static lyrics do not contain.
 */
export function plainLyricsFor(result: ILyricsResult): string {
  const synced = result.syncedLyrics ?? "";
  if (synced) return splitTimedLyrics(synced).lyrics ?? "";
  return result.plainLyrics ?? "";
}
