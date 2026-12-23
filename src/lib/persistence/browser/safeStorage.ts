/**
 * Safari-safe storage access.
 *
 * Safari (desktop private mode, iOS with cookies/site-data blocked, and some
 * ITP states) THROWS on any `localStorage` read/write. An unguarded access
 * inside a useState initializer crashes the first render — the app would not
 * show at all. These helpers swallow the error and behave as "nothing
 * stored", so the app renders and features degrade to their system-state
 * defaults instead of white-screening.
 */

export function safeStorageGet(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function safeStorageSet(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Storage unavailable — settings simply won't persist this session.
  }
}

/** Removes a stored value, ignoring a storage that refuses the write. */
export function safeStorageRemove(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {
    // Storage unavailable — nothing was persisted to remove.
  }
}

/**
 * A stored value parsed as JSON, or `undefined` when the key holds nothing or
 * holds something that is not JSON. Callers keep only their own shape check.
 */
export function safeStorageGetJson(key: string): unknown {
  const raw = safeStorageGet(key);
  if (raw === null) return undefined;
  try {
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
}

/** Stores a value as JSON, ignoring a storage that refuses the write. */
export function safeStorageSetJson(key: string, value: unknown): void {
  safeStorageSet(key, JSON.stringify(value));
}
