/**
 * Secret storage for remote music sources and plugin auth.
 *
 * Holds auth material (a password or token) keyed by a source id, separate
 * from the `MusicSource` entity — that contract intentionally never carries
 * credentials. Each namespace gets its own store, so a plugin id can never
 * collide with a source id.
 *
 * The browser binding encrypts each secret with a per-origin AES-GCM key kept
 * in IndexedDB. A desktop binding backs the same port with the OS keychain.
 *
 * @example
 * ```ts
 * const secrets = getSecretStore("subsonic");
 * await secrets.setSecret(sourceId, password);
 * ```
 *
 * @module
 */

/** One namespaced set of secrets, keyed by an arbitrary id. */
export interface SecretStore {
  /** Store or replace the secret for `key`. */
  setSecret(key: string, secret: string): Promise<void>;
  /** The secret for `key`, or null when unset or undecryptable. */
  getSecret(key: string): Promise<string | null>;
  /** Remove the secret for `key`. */
  deleteSecret(key: string): Promise<void>;
  /** Remove every secret in this namespace, and its wrapping key. */
  clearSecrets(): Promise<void>;
}

let provider: ((namespace: string) => SecretStore) | undefined;

/**
 * Bind the platform's secret storage. Called during bootstrap.
 *
 * @example
 * ```ts
 * setSecretStoreProvider(createEncryptedSecretStore);
 * ```
 */
export function setSecretStoreProvider(
  factory: (namespace: string) => SecretStore
): void {
  provider = factory;
}

/**
 * The secret store for one namespace.
 *
 * Throws when nothing is registered: a silent empty store would read as "no
 * saved password" and send the user back to a login form for no reason.
 *
 * @example
 * ```ts
 * const secrets = getSecretStore("plugin-oauth");
 * const token = await secrets.getSecret(pluginId);
 * ```
 */
export function getSecretStore(namespace: string): SecretStore {
  if (!provider) {
    throw new Error(
      "[core/ports/secrets] No secret store provider registered — call setSecretStoreProvider() during bootstrap."
    );
  }
  return provider(namespace);
}
