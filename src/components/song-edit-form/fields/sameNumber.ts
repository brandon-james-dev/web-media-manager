/**
 * Whether a numeric field's text still matches the song's stored number.
 *
 * The field holds text and the song holds a number, so a plain `!==` compares
 * `"120"` with `120` and reports every numeric field dirty forever. A blank
 * field means "no value", which matches an absent number.
 */
export function sameNumber(
  text: string,
  original: number | undefined
): boolean {
  if (text.trim() === "") return original === undefined;
  return Number(text) === original;
}
