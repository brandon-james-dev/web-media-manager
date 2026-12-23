/**
 * Small string preferences that must survive a reload.
 *
 * A language tag, a dismissed prompt: values the app reads on first render and
 * writes once. They are not catalog data, so they do not belong in a record
 * table, and they are not secrets, so they do not belong in the secret store.
 *
 * The browser binding stores them in `localStorage` behind the Safari-safe
 * guard. A desktop binding can back the same port with its own settings file.
 *
 * @example
 * ```ts
 * getPreferenceStore().set("wmm.language", "es-MX");
 * ```
 *
 * @module
 */

/** A keyed string preference store. */
export interface PreferenceStore {
  /** The stored value, or null when the key holds nothing. */
  get(key: string): string | null;
  /** Store or replace the value for `key`. */
  set(key: string, value: string): void;
  /** Remove the value for `key`. */
  remove(key: string): void;
}

let provider: (() => PreferenceStore) | undefined;

/**
 * Bind the platform's preference storage. Called during bootstrap.
 *
 * @example
 * ```ts
 * setPreferenceStoreProvider(() => browserPreferenceStore);
 * ```
 */
export function setPreferenceStoreProvider(
  factory: () => PreferenceStore
): void {
  provider = factory;
}

/**
 * Stands in before a binding is registered.
 *
 * Preferences are read during module init — the i18n service loads the stored
 * language in its constructor, which runs before `registerPlatformBindings()`
 * because imports evaluate first. Throwing there would break startup, so an
 * unbound store reads as "nothing stored" and drops writes, which is the same
 * degradation a storage-refusing browser already gets.
 */
const unboundPreferenceStore: PreferenceStore = {
  get: () => null,
  set: () => undefined,
  remove: () => undefined,
};

/**
 * The registered preference store, or a no-op store before bootstrap.
 *
 * @example
 * ```ts
 * const language = getPreferenceStore().get("wmm.language");
 * ```
 */
export function getPreferenceStore(): PreferenceStore {
  return provider ? provider() : unboundPreferenceStore;
}
