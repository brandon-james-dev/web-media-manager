import type { IndexableType, Table } from "dexie";
import type {
  RecordStore,
  RecordStoreProvider,
} from "@/core/ports";
import { getWmmMusicDb, type WmmMusicDb } from "./WmmMusicDb";

/**
 * The record-store port over Dexie.
 *
 * Every module table is a Dexie `Table`, so the port is a thin adapter: the
 * index methods take the index name as a string and forward it, which is what
 * lets a feature name an index without naming Dexie.
 */
class DexieRecordStore<T, K> implements RecordStore<T, K> {
  private readonly table: Table<T, K>;

  constructor(table: Table<T, K>) {
    this.table = table;
  }

  get(key: K): Promise<T | undefined> {
    return this.table.get(key);
  }

  getAll(): Promise<T[]> {
    return this.table.toArray();
  }

  async put(record: T): Promise<void> {
    await this.table.put(record);
  }

  async putAll(records: T[]): Promise<void> {
    if (records.length === 0) return;
    await this.table.bulkPut(records);
  }

  async delete(key: K): Promise<void> {
    await this.table.delete(key);
  }

  async clear(): Promise<void> {
    await this.table.clear();
  }

  keys(): Promise<K[]> {
    return this.table.toCollection().primaryKeys() as Promise<K[]>;
  }

  findByIndex(index: string, value: unknown): Promise<T[]> {
    return this.table.where(index).equals(value as IndexableType).toArray();
  }

  findOneByIndex(index: string, values: unknown[]): Promise<T | undefined> {
    return this.table
      .where(index)
      .equals(values as IndexableType)
      .first();
  }

  deleteByIndex(index: string, value: unknown): Promise<number> {
    return this.table.where(index).equals(value as IndexableType).delete();
  }

  deleteByIndexAnyOf(index: string, values: unknown[]): Promise<number> {
    return this.table
      .where(index)
      .anyOf(values as IndexableType[])
      .delete();
  }
}

/**
 * Builds the record-store provider over one database.
 *
 * The database is read lazily through `getWmmMusicDb` by default, so building
 * the provider does not open Dexie before the module tables are registered.
 *
 * @example
 * ```ts
 * setRecordStoreProvider(() => createDexieRecordStoreProvider());
 * ```
 */
export function createDexieRecordStoreProvider(
  db: () => WmmMusicDb = getWmmMusicDb
): RecordStoreProvider {
  return {
    store<T, K = string>(name: string): RecordStore<T, K> {
      return new DexieRecordStore<T, K>(db().table(name) as Table<T, K>);
    },
    async transaction(
      names: string[],
      work: () => Promise<void>
    ): Promise<void> {
      const database = db();
      await database.transaction(
        "rw",
        names.map((name) => database.table(name)),
        work
      );
    },
  };
}
