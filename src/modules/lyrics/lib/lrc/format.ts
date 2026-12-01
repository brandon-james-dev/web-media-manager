import type { ILyricLine } from "./types";
import { pad } from "./text";

/** Formats a time as an LRC timestamp, `[mm:ss.xx]`. */
export function formatTimestamp(ms: number): string {
  const total = Math.max(0, Math.round(ms));

  return `[${pad(Math.floor(total / 60_000), 2)}:${pad(
    Math.floor((total % 60_000) / 1000),
    2
  )}.${pad(Math.floor((total % 1000) / 10), 2)}]`;
}

/** Formats a time for display, `m:ss.mmm`. */
export function formatTimecode(ms: number): string {
  const total = Math.max(0, Math.round(ms));

  return `${Math.floor(total / 60_000)}:${pad(
    Math.floor((total % 60_000) / 1000),
    2
  )}.${pad(total % 1000, 3)}`;
}

/**
 * Parses a typed time back to milliseconds.
 *
 * Accepts `m:ss.mmm`, `m:ss.xx`, or plain seconds, so a hand-typed value and
 * the editor's own display format both round-trip. Returns null when the text
 * is not a time.
 */
export function parseTimecode(text: string): number | null {
  const trimmed = text.trim();
  if (trimmed === "") return null;

  const withMinutes = /^(\d{1,3}):(\d{1,2})(?:[.:](\d{1,3}))?$/.exec(trimmed);

  if (withMinutes) {
    const seconds = Number(withMinutes[2]);
    if (seconds > 59) return null;

    return (
      Number(withMinutes[1]) * 60_000 +
      seconds * 1000 +
      Number((withMinutes[3] ?? "0").padEnd(3, "0").slice(0, 3))
    );
  }

  const plain = /^(\d{1,5})(?:[.:](\d{1,3}))?$/.exec(trimmed);
  if (!plain) return null;

  return (
    Number(plain[1]) * 1000 +
    Number((plain[2] ?? "0").padEnd(3, "0").slice(0, 3))
  );
}

/** Serializes timed lines back to LRC text, sorted by time. */
export function serializeLrc(lines: ILyricLine[]): string {
  return [...lines]
    .sort((a, b) => a.timeMs - b.timeMs)
    .flatMap((line) =>
      // A placement holding several lines becomes one timestamped line each,
      // which is how LRC carries a multi-line lyric at a single moment.
      line.text
        .split(/\r?\n/)
        .map((part) => part.trim())
        .filter((part) => part !== "")
        .map((part) => `${formatTimestamp(line.timeMs)} ${part}`)
    )
    .join("\n");
}
