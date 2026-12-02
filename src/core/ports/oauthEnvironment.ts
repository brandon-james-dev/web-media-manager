/**
 * OAuth environment port.
 *
 * The plugin OAuth flow needs two things from the host that core cannot reach
 * on its own: the app's own origin, to build the absolute redirect URI a
 * provider dashboard has on file, and somewhere to park the PKCE verifier for
 * the return trip. A browser supplies `window.location.origin` and
 * `sessionStorage`; a server supplies its public base URL and a short-lived
 * store. Core stays free of both globals.
 *
 * @example
 * ```ts
 * setOAuthEnvironmentProvider(() => ({
 *   appOrigin: () => window.location.origin,
 *   readPending: () => sessionStorage.getItem("wmm.pluginOAuth.pending"),
 *   writePending: (value) =>
 *     value === null
 *       ? sessionStorage.removeItem("wmm.pluginOAuth.pending")
 *       : sessionStorage.setItem("wmm.pluginOAuth.pending", value),
 * }));
 * ```
 *
 * @module
 */
export interface OAuthEnvironment {
  /** The app's own origin, e.g. `https://example.test`. */
  appOrigin(): string;
  /** The parked pending-authorize payload, or `null` when none is stored. */
  readPending(): string | null;
  /** Stores the payload, or clears it when the value is `null`. */
  writePending(value: string | null): void;
}

let oauthEnvironmentProvider: (() => OAuthEnvironment) | null = null;

/**
 * Registers the platform's OAuth environment during bootstrap.
 *
 * @example
 * ```ts
 * setOAuthEnvironmentProvider(() => new BrowserOAuthEnvironment());
 * ```
 */
export function setOAuthEnvironmentProvider(
  provider: () => OAuthEnvironment
): void {
  oauthEnvironmentProvider = provider;
}

/**
 * Returns the registered OAuth environment.
 *
 * @example
 * ```ts
 * const origin = getOAuthEnvironment().appOrigin();
 * ```
 */
export function getOAuthEnvironment(): OAuthEnvironment {
  if (!oauthEnvironmentProvider) {
    throw new Error(
      "[core/ports/oauthEnvironment] No OAuth environment registered — call setOAuthEnvironmentProvider() during bootstrap."
    );
  }
  return oauthEnvironmentProvider();
}
