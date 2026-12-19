import {
  safeStorageGetJson,
  safeStorageSetJson,
} from "@/lib/persistence/browser/safeStorage";
import { isTrackColumnId } from "./trackColumns";
import type { TrackTableSort } from "./ThemeTrackTable";

/**
 * The sort stored under one key: a sort, `null` when the reader cleared it,
 * or `undefined` when the key holds nothing readable.
 *
 * @example
 * ```xml
 * <TrackList variant="table" columns="title artist" sortBy="title" />
 * ```
 * @example
 * ```ts
 * readStoredSort("wmm.themeTrackList.glass-player.library.sort");
 * // { column: "title", desc: false }
 * ```
 */
export function readStoredSort(key: string): TrackTableSort | null | undefined {
  const parsed = safeStorageGetJson(key);
  if (parsed === undefined) return undefined;
  if (parsed === null) return null;
  if (typeof parsed !== "object") return undefined;
  const { column, desc } = parsed as { column?: unknown; desc?: unknown };
  if (typeof column !== "string" || !isTrackColumnId(column)) {
    return undefined;
  }
  if (typeof desc !== "boolean") return undefined;
  return { column, desc };
}

/**
 * Stores one key's sort, or `null` when the page has no sort, ignoring a
 * storage that refuses the write.
 *
 * @example
 * ```xml
 * <TrackList variant="table" columns="title artist" sortBy="artist" />
 * ```
 * @example
 * ```ts
 * writeStoredSort("wmm.themeTrackList.glass-player.library.sort", {
 *   column: "artist",
 *   desc: true,
 * });
 * ```
 */
export function writeStoredSort(
  key: string,
  sort: TrackTableSort | undefined
): void {
  safeStorageSetJson(key, sort ?? null);
}
