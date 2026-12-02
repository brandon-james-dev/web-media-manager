/** Every index letter a list can bucket under: `#` then A–Z. */
export const ALPHABET_LETTERS = ["#", ..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"];

/**
 * Letter inventories for the languages the app ships a pack for.
 *
 * `Intl` has no API that returns a locale's alphabet — `Intl.Collator` orders
 * strings and `Intl.Segmenter` splits them, but neither enumerates letters —
 * so the inventory is a table keyed by language subtag. Only the languages in
 * `src/i18n` are listed; anything else falls back to Latin.
 */
const LOCALE_ALPHABETS: Record<string, readonly string[]> = {
  en: ALPHABET_LETTERS,
  es: ALPHABET_LETTERS,
};

/**
 * The index letters for a language, `#` first.
 *
 * @example
 * ```ts
 * alphabetForLocale("ru-RU")[1]; // "А"
 * alphabetForLocale("en-US")[1]; // "A"
 * ```
 */
export function alphabetForLocale(locale?: string): readonly string[] {
  const language = (locale ?? "").split("-")[0].toLowerCase();
  return LOCALE_ALPHABETS[language] ?? ALPHABET_LETTERS;
}

/**
 * Index letter of a string: the first letter of any script, or "#" when the
 * string does not start with one.
 *
 * Diacritics fold onto their base letter, so "Édith" buckets under "E". The
 * test is `\p{L}` rather than `A-Z`, so a Cyrillic, Greek or CJK title keeps
 * its own first letter instead of collapsing into "#".
 */
export function firstLetter(text: string | null | undefined): string | null {
  const first = text?.trim().normalize("NFD").charAt(0).toUpperCase();
  if (!first) return null;
  return /\p{L}/u.test(first) ? first : "#";
}

/**
 * The index letters a list actually uses, ordered for the active locale.
 *
 * Derived from the items rather than a fixed A–Z table: a library of Cyrillic
 * or Greek titles gets its own letters, and a Latin library is not padded with
 * letters it never reaches. `Intl.Collator` orders them the way the locale
 * sorts, so "Å" and "Ä" land after "Z" in Swedish instead of beside "A".
 *
 * @example
 * ```ts
 * buildAlphabet(["Abba", "Åke", "Beck"], "sv"); // ["A", "B", "Å"]
 * ```
 */
export function buildAlphabet(
  keys: Iterable<string | null | undefined>,
  locale?: string
): string[] {
  const letters = new Set<string>();
  for (const key of keys) {
    const letter = firstLetter(key);
    if (letter) letters.add(letter);
  }

  const collator = new Intl.Collator(locale, { sensitivity: "base" });
  return [...letters].sort((a, b) => {
    if (a === "#") return -1;
    if (b === "#") return 1;
    return collator.compare(a, b);
  });
}

/** Position of the first key starting with each letter, in list order. */
export function buildLetterIndex(
  keys: readonly (string | null | undefined)[]
): Map<string, number> {
  const index = new Map<string, number>();
  keys.forEach((key, i) => {
    const letter = firstLetter(key);
    if (letter && !index.has(letter)) index.set(letter, i);
  });
  return index;
}

/**
 * The letter a list position belongs to: the last letter whose first item is
 * at or before `position`. Before the first letter, returns the earliest one.
 *
 * @example
 * ```ts
 * letterForPosition(buildLetterIndex(["Abba", "Beck"]), 1); // "B"
 * ```
 */
export function letterForPosition(
  index: ReadonlyMap<string, number>,
  position: number
): string | null {
  let best: string | null = null;
  let bestPos = -Infinity;
  let earliest: string | null = null;
  let earliestPos = Infinity;

  for (const [letter, pos] of index) {
    if (pos <= position && pos > bestPos) {
      best = letter;
      bestPos = pos;
    }
    if (pos < earliestPos) {
      earliest = letter;
      earliestPos = pos;
    }
  }

  return best ?? earliest;
}

/**
 * Scroll a ScrollArea so the item at `index` of `count` uniform items is at
 * the top. Proportional rather than per-element so it also works for
 * virtualized lists and multi-column grids.
 *
 * @example
 * ```ts
 * scrollListToIndex(gridRef.current, letterIndex.get("M") ?? 0, albums.length);
 * ```
 */
export function scrollListToIndex(
  root: HTMLElement | null,
  index: number,
  count: number
) {
  const viewport = root?.querySelector<HTMLElement>(
    '[data-slot="scroll-area-viewport"]'
  );
  if (!viewport || count <= 0) return;
  const max = viewport.scrollHeight - viewport.clientHeight;
  viewport.scrollTop = Math.min(max, (index / count) * viewport.scrollHeight);
}
