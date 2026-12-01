/**
 * Dexie table registration.
 *
 * The schema lives in `lib/persistence`, but a module owns its own data. A
 * module declares its tables in its manifest and the registry registers them at
 * bootstrap, before the database opens. `WmmMusicDb` builds its `version(1)`
 * schema from the core tables plus whatever modules registered.
 *
 * Registration must happen before the first `getWmmMusicDb()` call, because
 * Dexie fixes the schema when the database opens. Registering afterwards throws
 * instead of silently producing a database without the table.
 *
 * @example
 * ```ts
 * registerDbTables([{ name: "visualizerFrames", schema: "songId, createdAt" }]);
 * ```
 *
 * @module
 */

/** One Dexie table: its name and its index specification. */
export interface DbTableSpec {
  /** The table name, as used by `db.table(name)`. */
  readonly name: string;
  /** The Dexie index string, e.g. `"++id, songId, createdAt"`. */
  readonly schema: string;
}

const registered = new Map<string, string>();
let opened = false;

/**
 * Registers module tables. Returns a disposer that removes the tables this call
 * added, if the database has not opened yet.
 *
 * @example
 * ```ts
 * const dispose = registerDbTables(visualizersModule.tables ?? []);
 * ```
 */
export function registerDbTables(tables: readonly DbTableSpec[]): () => void {
  if (opened) {
    throw new Error(
      "[persistence] registerDbTables() ran after the database opened. " +
        "Register module tables during bootstrap, before the first store access."
    );
  }

  const added: string[] = [];
  for (const table of tables) {
    if (registered.has(table.name)) continue;
    registered.set(table.name, table.schema);
    added.push(table.name);
  }

  return () => {
    for (const name of added) registered.delete(name);
  };
}

/** Every module-registered table, keyed by name. */
export function getRegisteredDbTables(): ReadonlyMap<string, string> {
  return new Map(registered);
}

/**
 * Marks the schema as fixed. `WmmMusicDb` calls this when it opens, so a late
 * registration fails loudly instead of being ignored.
 */
export function markDbOpened(): void {
  opened = true;
}

/** Test seam: forget the registered tables and the opened flag. */
export function resetDbTablesForTest(): void {
  registered.clear();
  opened = false;
}
