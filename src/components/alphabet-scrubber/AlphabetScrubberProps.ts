export interface AlphabetScrubberProps {
  availableLetters: ReadonlySet<string>;
  onSelect: (letter: string) => void;
  /**
   * Letters to render, in list order. Defaults to `ALPHABET_LETTERS`; a page
   * passes the letters its data actually uses, ordered for the locale.
   */
  letters?: readonly string[];
  /** First item index per letter, so a wheel step can snap to a letter. */
  letterIndex?: ReadonlyMap<string, number>;
  /** Number of items in the list, paired with `letterIndex`. */
  itemCount?: number;
  side?: "left" | "right";
  className?: string;
  autoHide?: boolean;
  /** Stay hidden until the pointer is over the strip (desktop). */
  hoverOnly?: boolean;
  /** Letters run Z to A, matching a descending list. */
  reversed?: boolean;
  scrollRef?: React.RefObject<HTMLElement | null>;
}
