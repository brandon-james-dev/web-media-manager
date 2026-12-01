/**
 * How a caller asks a repository for a page of items: a predicate, a sort, and
 * a window. Generic over the item type, so the kernel stays free of any
 * particular model.
 *
 * @example
 * ```ts
 * const options: QueryOptions<Song> = {
 *   sort: { selector: (song) => song.title, desc: false },
 *   skip: 0,
 *   take: 50,
 * };
 * ```
 */
export type QueryOptions<T> = {
  filter?: (item: T) => boolean;

  sort?: {
    selector: (item: T) => any;
    desc: boolean;
  };

  skip?: number;
  take?: number;
  page?: number;

  /**
   * List items the user hid from the library. Off by default: the store drops
   * them from the result, so no caller can list them by accident. Only the
   * Songs page's "show hidden" switch turns it on.
   */
  includeHidden?: boolean;
};
