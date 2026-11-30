import type { ILyricLine } from "./types";

/** Left-pads a number with zeros to `width` digits. */
export function pad(value: number, width: number): string {
  return String(value).padStart(width, "0");
}

/** Splits static lyrics into trimmed, non-empty lines. */
export function staticLines(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line !== "");
}

/** The non-empty lines a placement carries. */
export function lineParts(line: ILyricLine): string[] {
  return line.text
    .split(/\r?\n/)
    .map((part) => part.trim())
    .filter((part) => part !== "");
}

/**
 * Appends a lyric line to the static lyrics unless it is already there.
 * Returns the text unchanged when the line already appears.
 */
export function appendStaticLine(staticLyrics: string, line: string): string {
  const text = line.trim();
  if (text === "") return staticLyrics;
  if (staticLines(staticLyrics).includes(text)) return staticLyrics;

  const trimmed = staticLyrics.replace(/\s+$/, "");
  return trimmed === "" ? text : `${trimmed}\n${text}`;
}
