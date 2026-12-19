import type { DataSourceResult } from "./DataSourceResult";
import type { QueryOptions } from "./QueryOptions";
import { compareValues } from "./ordering";

/**
 * Applies a query to an array already in memory: sort, predicate, an optional
 * exclusion, then the window, wrapped in the same envelope every store
 * returns.
 *
 * Shared so a caller holding the rows it needs — a provider that already
 * loaded the library — can answer a query without a round trip to storage,
 * and still get the same ordering, filtering and paging semantics a store
 * gives. `exclude` is how a caller applies a rule the store owns without
 * reimplementing it, such as dropping hidden rows.
 *
 * @example
 * ```ts
 * const result = applyQuery(songs, { sort: { selector: selectors.title, desc: false } });
 * ```
 * @example
 * ```ts
 * const result = applyQuery(songs, query, (song) => hidden.has(song.id));
 * ```
 *
 * @module
 */
export function applyQuery<T>(
  items: readonly T[],
  options: QueryOptions<T>,
  exclude?: (item: T) => boolean
): DataSourceResult<T> {
  const { filter, sort, skip, take, page } = options;

  let result = [...items];

  if (sort) {
    const { selector, desc, tieBreaker } = sort;

    const valueOf =
      typeof selector === "string"
        ? (item: T) => (item as Record<string, unknown>)[selector]
        : selector;

    result.sort((a, b) => {
      const order = compareValues(valueOf(a), valueOf(b));

      if (order !== 0) return desc ? -order : order;
      return tieBreaker?.(a, b) ?? 0;
    });
  }

  if (filter) {
    result = result.filter(filter);
  }

  if (exclude) {
    result = result.filter((item) => !exclude(item));
  }

  const filteredCount = result.length;

  const start = skip ?? 0;
  const end = take ? start + take : undefined;

  return {
    data: result.slice(start, end),
    total: items.length,
    filteredCount,
    page: take ? Math.floor(start / take) : page,
    skip,
  };
}
