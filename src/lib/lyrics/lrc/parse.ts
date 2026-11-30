import type { ILyricLine } from "./types";
import { serializeLrc } from "./format";

const TIMESTAMP = /\[(\d{1,3}):(\d{2})(?:[.:](\d{1,3}))?\]/g;

/**
 * Parses LRC text into timed lines, sorted by time.
 *
 * A line may carry several timestamps (a repeated chorus); each becomes its
 * own placement. Lines without a timestamp are ignored, so a file that mixes
 * plain and timed lyrics still parses.
 */
export function parseLrc(text: string | undefined): ILyricLine[] {
  if (!text) return [];

  const lines: ILyricLine[] = [];

  for (const raw of text.split(/\r?\n/)) {
    const stamps = [...raw.matchAll(TIMESTAMP)];
    if (stamps.length === 0) continue;

    const body = raw.replace(TIMESTAMP, "").trim();
    // A timestamp with no text is a gap marker, not a placement.
    if (body === "") continue;

    for (const stamp of stamps) {
      const minutes = Number(stamp[1]);
      const seconds = Number(stamp[2]);
      // LRC fractions are centiseconds when two digits, tenths when one.
      const fraction = Number((stamp[3] ?? "0").padEnd(3, "0").slice(0, 3));

      lines.push({
        timeMs: minutes * 60_000 + seconds * 1000 + fraction,
        text: body,
      });
    }
  }

  return mergeSameTime(lines.sort((a, b) => a.timeMs - b.timeMs));
}

/**
 * Folds lines that share a timestamp into one placement whose text carries a
 * line break, so a two-line lyric placed at one moment round-trips as a single
 * placement instead of two entries at the same time.
 */
function mergeSameTime(lines: ILyricLine[]): ILyricLine[] {
  const merged: ILyricLine[] = [];

  for (const line of lines) {
    const previous = merged[merged.length - 1];

    if (previous && previous.timeMs === line.timeMs) {
      previous.text = `${previous.text}\n${line.text}`;
      continue;
    }

    merged.push({ ...line });
  }

  return merged;
}

/**
 * Splits a lyrics tag into its plain and timed halves.
 *
 * Files store timed lyrics as LRC inside the ordinary lyrics tag, because the
 * tag library exposes no separate synchronized-lyrics accessor. Reading it back
 * therefore means detecting timestamps: when the text carries them it becomes
 * `syncedLyrics`, and the same lines without timestamps become `lyrics`.
 * Text with no timestamps is plain lyrics and leaves `syncedLyrics` unset.
 */
export function splitTimedLyrics(text: string | undefined): {
  lyrics?: string;
  syncedLyrics?: string;
} {
  if (!text) return {};

  const lines = parseLrc(text);
  if (lines.length === 0) return { lyrics: text };

  return {
    lyrics: lines.map((line) => line.text).join("\n"),
    syncedLyrics: serializeLrc(lines),
  };
}
