/**
 * A keyed record table, independent of the storage engine.
 *
 * Every module-owned table is a flat set of records with one primary key and a
 * few secondary indexes, so one port covers them all instead of a bespoke
 * interface per feature. The browser binding implements it over Dexie; a
 * desktop or server binding implements it over SQLite.
 *
 * @example
 * ```ts
 * const store = getRecordStoreProvider().store<HiddenTrackRecord>("hiddenTracks");
 * await store.putAll(records);
 * ```
 *
 * @module
 */

/** One keyed table of records. */
export interface RecordStore<T, K = string> {
  /** The record with this primary key, or undefined when there is none. */
  get(key: K): Promise<T | undefined>;
  /** Every record in the table. */
  getAll(): Promise<T[]>;
  /** Insert or replace one record. */
  put(record: T): Promise<void>;
  /** Insert or replace several records in one write. */
  putAll(records: T[]): Promise<void>;
  /** Remove one record by primary key. */
  delete(key: K): Promise<void>;
  /** Remove every record in the table. */
  clear(): Promise<void>;
  /** Every primary key, without loading the records. */
  keys(): Promise<K[]>;
  /** Records whose `index` field equals `value`. */
  findByIndex(index: string, value: unknown): Promise<T[]>;
  /** The first record whose compound `index` equals `values`. */
  findOneByIndex(index: string, values: unknown[]): Promise<T | undefined>;
  /** Remove records whose `index` field equals `value`; returns the count. */
  deleteByIndex(index: string, value: unknown): Promise<number>;
  /** Remove records whose `index` field is any of `values`; returns the count. */
  deleteByIndexAnyOf(index: string, values: unknown[]): Promise<number>;
}

/**
 * The platform's record tables.
 *
 * A binding supplies the tables it owns and an atomic write unit, so a feature
 * never names the storage engine. `transaction` exists because a package
 * install writes its rows and its files together: a half-written install would
 * leave a theme listed with no bytes.
 *
 * @example
 * ```ts
 * const provider = getRecordStoreProvider();
 * await provider.transaction(["themes", "themeFiles"], async () => {
 *   await provider.store("themes").put(theme);
 * });
 * ```
 */
export interface RecordStoreProvider {
  /** The table registered under `name`. */
  store<T, K = string>(name: string): RecordStore<T, K>;
  /** Run `work` as one atomic unit over the named tables. */
  transaction(names: string[], work: () => Promise<void>): Promise<void>;
}

let provider: (() => RecordStoreProvider) | undefined;

/**
 * Bind the platform's record tables. Called during bootstrap.
 *
 * @example
 * ```ts
 * setRecordStoreProvider(() => createDexieRecordStoreProvider());
 * ```
 */
export function setRecordStoreProvider(factory: () => RecordStoreProvider): void {
  provider = factory;
}

/**
 * The registered record tables.
 *
 * Throws when nothing is registered: a silent empty store would read as "no
 * hidden songs" or "no installed themes", which is worse than a job that says
 * why it could not run.
 *
 * @example
 * ```ts
 * const hidden = getRecordStoreProvider().store<HiddenTrackRecord>("hiddenTracks");
 * ```
 */
export function getRecordStoreProvider(): RecordStoreProvider {
  if (!provider) {
    throw new Error(
      "[core/ports/recordStore] No record store provider registered — call setRecordStoreProvider() during bootstrap."
    );
  }
  return provider();
}
