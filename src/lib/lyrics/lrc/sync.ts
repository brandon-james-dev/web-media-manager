import type { ILyricLine } from "./types";
import { lineParts, staticLines } from "./text";

/**
 * Drops the placements that an insertion invalidated.
 *
 * Adding a line shifts everything after it, so the timings that follow the
 * insertion no longer line up and are removed. Rewriting or deleting a line
 * leaves the placements alone: the user is editing the text, not re-timing the
 * song, and wiping every later timing on each keystroke made the editor
 * unusable.
 */
export function trimPlacementsAfterInsertion(
  previousLyrics: string,
  nextLyrics: string,
  lines: ILyricLine[]
): ILyricLine[] {
  const previous = staticLines(previousLyrics);
  const next = staticLines(nextLyrics);

  // Only an addition shifts the lines that follow it.
  if (next.length <= previous.length) return lines;

  let insertedAt = 0;
  while (
    insertedAt < previous.length &&
    previous[insertedAt] === next[insertedAt]
  ) {
    insertedAt++;
  }

  // Keep the placements that sit before the inserted line. Positions are
  // mapped through the insertion rather than searched for by text: a lyric that
  // repeats would otherwise match its earlier occurrence and shift every later
  // timing onto the wrong line.
  const shift = next.length - previous.length;
  const kept: ILyricLine[] = [];
  let cursor = 0;

  for (const line of [...lines].sort((a, b) => a.timeMs - b.timeMs)) {
    const parts = lineParts(line);

    if (parts.length === 0) continue;

    const index = previous.indexOf(parts[0], cursor);

    // A placement whose line is no longer present cannot be located, so it is
    // treated as sitting where the cursor already is. That keeps it when the
    // insertion is later in the song and drops it when the insertion is before
    // it, which is what "remove the timings after the added line" means.
    if (index === -1) {
      if (cursor >= insertedAt) break;
      kept.push(line);
      continue;
    }

    const mapped = index < insertedAt ? index : index + shift;

    if (mapped >= insertedAt) break;

    kept.push(line);
    cursor = index + parts.length;
  }

  return kept;
}

/**
 * Keeps the placements in step with an edit to the static lyrics.
 *
 * A rewrite (same line count) keeps every timing and adopts the new text, so
 * fixing a typo in the lyrics fixes the placement that carries it. An insertion
 * or a deletion shifts the lines that follow, so those timings are dropped
 * instead of being left pointing at the wrong line.
 */
export function syncPlacementsToLyrics(
  previousLyrics: string,
  nextLyrics: string,
  lines: ILyricLine[]
): ILyricLine[] {
  const previous = staticLines(previousLyrics);
  const next = staticLines(nextLyrics);

  if (next.length > previous.length) {
    return trimPlacementsAfterInsertion(previousLyrics, nextLyrics, lines);
  }

  if (next.length < previous.length) {
    let common = 0;
    while (common < next.length && previous[common] === next[common]) common++;

    const kept: ILyricLine[] = [];
    let cursor = 0;

    for (const line of [...lines].sort((a, b) => a.timeMs - b.timeMs)) {
      const parts = lineParts(line);

      if (parts.length === 0) continue;

      // Advance through the previous lyrics so a repeated line maps to its own
      // occurrence instead of the first one.
      const index = previous.indexOf(parts[0], cursor);

      if (index === -1 || index + parts.length > common) continue;

      kept.push(line);
      cursor = index + parts.length;
    }

    return kept;
  }

  const ordered = [...lines].sort((a, b) => a.timeMs - b.timeMs);
  const updated: ILyricLine[] = [];
  let cursor = 0;

  for (const line of ordered) {
    const parts = lineParts(line);
    const index = previous.indexOf(parts[0], cursor);

    if (index === -1) {
      updated.push(line);
      continue;
    }

    const replacement = next.slice(index, index + parts.length);

    if (replacement.length !== parts.length) {
      updated.push(line);
      continue;
    }

    updated.push({ timeMs: line.timeMs, text: replacement.join("\n") });
    cursor = index + parts.length;
  }

  return updated;
}
