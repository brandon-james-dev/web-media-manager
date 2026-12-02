import {
  setOAuthEnvironmentProvider,
  type OAuthEnvironment,
} from "@/core/ports/oauthEnvironment";
import { PLUGIN_OAUTH_PENDING_KEY } from "@/core/plugins/pluginOAuth";

/**
 * The browser's OAuth environment: the page origin and `sessionStorage`.
 *
 * `sessionStorage` is scoped to the tab, which is what the PKCE verifier needs
 * — it must survive the redirect away to the provider and back, and must not
 * outlive the tab. A restricted context (private mode) throws on access, so
 * every call is guarded and the flow still completes within one page load.
 *
 * @example
 * ```ts
 * registerBrowserOAuthEnvironment();
 * ```
 *
 * @module
 */
class BrowserOAuthEnvironment implements OAuthEnvironment {
  appOrigin(): string {
    return window.location.origin;
  }

  readPending(): string | null {
    try {
      return sessionStorage.getItem(PLUGIN_OAUTH_PENDING_KEY);
    } catch {
      return null;
    }
  }

  writePending(value: string | null): void {
    try {
      if (value === null) {
        sessionStorage.removeItem(PLUGIN_OAUTH_PENDING_KEY);
      } else {
        sessionStorage.setItem(PLUGIN_OAUTH_PENDING_KEY, value);
      }
    } catch {
      // storage-restricted context; the flow still works within one page load
    }
  }
}

/**
 * Binds the browser OAuth environment. Called once during bootstrap.
 *
 * @example
 * ```ts
 * registerBrowserOAuthEnvironment();
 * ```
 */
export function registerBrowserOAuthEnvironment(): void {
  setOAuthEnvironmentProvider(() => new BrowserOAuthEnvironment());
}
