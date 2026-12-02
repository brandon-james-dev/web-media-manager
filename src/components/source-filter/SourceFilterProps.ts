export type SourceFilterProps = {
  /** Ids of the sources currently filtering the page; empty means "all". */
  selected: string[];
  onSelectedChange: (ids: string[]) => void;
  /**
   * Element the popup is positioned against — the search field, so the popup
   * opens centred on it rather than on this button. Typing in that element
   * also keeps the popup open.
   */
  anchor?: HTMLElement | null;
  /**
   * Whether hidden songs are listed. Omitted by a host that has no song
   * provider (the theme widget's search box), which hides the visibility
   * section rather than offering a switch that cannot work.
   */
  showHidden?: boolean;
  onShowHiddenChange?: (next: boolean) => void;
  /** How many songs are hidden, so the switch can say what it would reveal. */
  hiddenCount?: number;
};
