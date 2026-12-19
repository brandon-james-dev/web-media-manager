/**
 * Field readers for plugin response mapping.
 *
 * A plugin manifest maps its provider's JSON onto app fields with dot paths
 * (`"data.album.title"`). These readers walk such a path and coerce the value,
 * returning `undefined` instead of throwing so a missing or mistyped field
 * simply leaves the app field unset.
 *
 * This module imports nothing on purpose: the plugin source strategy and the
 * lyrics service are reachable from workers, and `pluginRequest` pulls in the
 * secret store and the plugin manager port at module scope.
 */

/** Reads a dot path out of a parsed JSON value. */
export function readPath(record: unknown, path: string): unknown {
  let current: unknown = record;
  for (const segment of path.split(".")) {
    if (typeof current !== "object" || current === null) {
      return undefined;
    }
    current = (current as Record<string, unknown>)[segment];
  }
  return current;
}

/** Reads a non-empty string at a dot path. */
export function readStringField(record: unknown, key: string | undefined): string | undefined {
  if (!key) return undefined;
  const value = readPath(record, key);
  return typeof value === "string" && value.trim() ? value : undefined;
}

/** Reads a finite number at a dot path. */
export function readNumberField(record: unknown, key: string | undefined): number | undefined {
  if (!key) return undefined;
  const value = readPath(record, key);
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

/** Reads a boolean at a dot path. */
export function readBooleanField(record: unknown, key: string | undefined): boolean | undefined {
  if (!key) return undefined;
  const value = readPath(record, key);
  return typeof value === "boolean" ? value : undefined;
}

/**
 * Reads a year at a dot path.
 *
 * Providers disagree on the shape: some send `1987`, others a full date like
 * `1987-01-01`. A number is taken as-is; a string contributes its leading four
 * digits, so a release date maps to the year the editor shows.
 */
export function readYearField(record: unknown, key: string | undefined): number | undefined {
  if (!key) return undefined;
  const value = readPath(record, key);
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }
  if (typeof value !== "string") {
    return undefined;
  }
  const match = /^(\d{4})/.exec(value.trim());
  return match ? Number(match[1]) : undefined;
}
