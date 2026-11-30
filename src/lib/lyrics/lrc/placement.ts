import type { ILyricLine } from "./types";
import { lineParts, staticLines } from "./text";

/**
 * Whether a placement may be added at `timeMs`.
 *
 * A timing may land anywhere the song has room for it, including between two
 * existing placements, so a line missing from the middle of the lyrics can be
 * timed without re-timing everything after it. Only an already occupied moment
 * is refused: two placements at the same time cannot both be right.
 */
export function canPlaceAt(timeMs: number, lines: ILyricLine[]): boolean {
  return !lines.some((line) => Math.abs(line.timeMs - timeMs) < 1);
}

/**
 * The placement being sung at `cursorMs`: the last one at or before the cursor.
 *
 * Playback leaves the cursor a few milliseconds past the placement it started
 * on, so the comparison is inclusive. Returns null before the first placement,
 * which is the intro of the song rather than any line.
 */
export function activePlacementAt(
  lines: ILyricLine[],
  cursorMs: number
): ILyricLine | null {
  let active: ILyricLine | null = null;
  for (const line of lines) {
    if (line.timeMs <= cursorMs && (!active || line.timeMs > active.timeMs)) {
      active = line;
    }
  }
  return active;
}

/**
 * The window a placement is allowed to sit in, bounded by its neighbours.
 *
 * A lyric that is in the static text but carries no timing was either never
 * timed or was deliberately removed from the timing side. Either way it has a
 * fixed place in the lyrics, so its timing belongs between the placement before
 * it and the placement after it. `minMs` is null when nothing precedes it and
 * `maxMs` is null when nothing follows it.
 */
export function placementWindow(
  staticLyrics: string,
  lines: ILyricLine[],
  texts: string[]
): { minMs: number | null; maxMs: number | null } {
  const source = staticLines(staticLyrics);
  const ordered = [...lines].sort((a, b) => a.timeMs - b.timeMs);

  // Walk the placements in order, matching each to the static line it carries,
  // so a repeated line maps to its own occurrence rather than the first one.
  const timedAt = new Map<number, number>();
  let cursor = 0;

  for (const line of ordered) {
    const parts = lineParts(line);

    const first = parts[0];
    if (first === undefined) continue;

    const index = source.indexOf(first, cursor);
    if (index === -1) continue;

    for (let offset = 0; offset < parts.length; offset++) {
      timedAt.set(index + offset, line.timeMs);
    }

    cursor = index + parts.length;
  }

  const target = texts.find((text) => text.trim() !== "");
  if (target === undefined) return { minMs: null, maxMs: null };

  // Prefer an occurrence the user has removed from timing. When every
  // occurrence is already timed the line is being re-timed, so fall back to the
  // first one: its own placement is excluded by the neighbour scans below, which
  // leaves the gap between the placements either side of it.
  const untimed = source.findIndex(
    (text, index) => text === target.trim() && !timedAt.has(index)
  );
  const at =
    untimed !== -1
      ? untimed
      : source.findIndex((text) => text === target.trim());

  if (at === -1) return { minMs: null, maxMs: null };

  let minMs: number | null = null;
  for (let index = at - 1; index >= 0; index--) {
    const time = timedAt.get(index);
    if (time !== undefined) {
      minMs = time;
      break;
    }
  }

  let maxMs: number | null = null;
  for (let index = at + 1; index < source.length; index++) {
    const time = timedAt.get(index);
    if (time !== undefined) {
      maxMs = time;
      break;
    }
  }

  return { minMs, maxMs };
}

/**
 * Whether `timeMs` sits strictly inside a window. A null bound is open, so an
 * untimed first line may be placed any time before the next placement.
 */
export function isInsideWindow(
  timeMs: number,
  window: { minMs: number | null; maxMs: number | null }
): boolean {
  if (window.minMs !== null && timeMs <= window.minMs) return false;
  if (window.maxMs !== null && timeMs >= window.maxMs) return false;

  return true;
}

/**
 * Maps each static lyric line to the placement that times it.
 *
 * Placements are walked in time order against the lyrics in order, so a line
 * that repeats maps to its own occurrence. Looking a line up by text alone
 * would give every repeat the first occurrence's timing.
 */
export function mapPlacementsToLines(
  staticLyrics: string,
  lines: ILyricLine[]
): Array<ILyricLine | undefined> {
  const source = staticLines(staticLyrics);
  const mapped: Array<ILyricLine | undefined> = Array.from({
    length: source.length,
  });
  let cursor = 0;

  for (const line of [...lines].sort((a, b) => a.timeMs - b.timeMs)) {
    const parts = lineParts(line);
    if (parts.length === 0) continue;

    let start = -1;
    let at = cursor;
    let matched = true;

    for (const part of parts) {
      const found = source.indexOf(part, at);

      if (found === -1) {
        matched = false;
        break;
      }

      if (start === -1) start = found;
      at = found + 1;
    }

    if (!matched) continue;

    for (let index = start; index < at; index++) {
      mapped[index] = line;
    }

    cursor = at;
  }

  return mapped;
}
