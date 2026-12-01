import type { ILyricLine, ISyncIssue } from "./types";
import { staticLines } from "./text";

/**
 * Checks that every timed line appears in the static lyrics, in order.
 *
 * The timed lines must be a subsequence of the static lines: partial timing is
 * allowed (some lines timed, others not yet), but a timed line that the static
 * lyrics do not contain, or that appears before an earlier timed line, is a
 * mismatch. That is the rule that keeps the two fields from drifting apart.
 */
export function validateSync(
  staticLyrics: string,
  lines: ILyricLine[]
): ISyncIssue[] {
  const source = staticLines(staticLyrics);
  const issues: ISyncIssue[] = [];
  let cursor = 0;

  lines.forEach((line, lineIndex) => {
    // A placement may hold several lines; each must appear in order.
    const parts = line.text
      .split(/\r?\n/)
      .map((part) => part.trim())
      .filter((part) => part !== "");

    for (const text of parts) {
      const found = source.indexOf(text, cursor);

      if (found === -1) {
        issues.push({
          lineIndex,
          text,
          reason: source.includes(text) ? "out-of-order" : "missing",
        });
        return;
      }

      cursor = found + 1;
    }
  });

  return issues;
}
