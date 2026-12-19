/**
 * Repository primitives: the generic storage contract, its query shape and its
 * result envelope.
 *
 * Generic over the item type, so a server store and the browser store share
 * one contract without the kernel knowing about `Song`.
 *
 * @example
 * ```ts
 * const store: IRepository<Playlist> = new MemoryStore<Playlist>();
 * ```
 * @example
 * ```ts
 * const result: DataSourceResult<Song> = await store.filter({ take: 50 });
 * ```
 *
 * @module
 */
export type { DataSourceResult } from "./DataSourceResult";
export type { DataChangedCallback, IRepository } from "./IRepository";
export type { QueryOptions } from "./QueryOptions";
export { applyQuery } from "./applyQuery";
export { compareDiscThenTrack, compareNumbersLast, compareValues } from "./ordering";
export type { DiscTrackOrderable } from "./ordering";
