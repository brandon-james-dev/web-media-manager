import type {
  PluginMetadataAuthDescriptor,
  PluginMetadataOAuthDescriptor,
} from "./contracts";
import { expandHeaders, expandTemplate } from "./expandTemplate";
import { getPluginManager } from "./pluginManagerPort";
import { getOAuthEnvironment } from "@/core/ports/oauthEnvironment";
import { createEncryptedSecretStore } from "@/lib/secrets/encryptedSecretStore";
import { readPath, resolvePluginAuthHeader } from "./pluginRequest";

/**
 * Interactive OAuth 2.0 authorization-code flow with PKCE for declarative
 * metadata providers.
 *
 * A manifest cannot sign a JWT or keep a client secret, so a provider that
 * needs the user's own account authorizes through the browser: the host opens
 * the authorize URL, receives the code on its callback route, and exchanges it
 * at the token endpoint. Tokens live in the encrypted secret store keyed by
 * plugin id, never in the settings row.
 */

const oauthSecrets = createEncryptedSecretStore("plugin-oauth");

/** Where the pending authorize attempt is parked between redirect and return. */
/** Session key the browser binding stores the pending payload under. */
export const PLUGIN_OAUTH_PENDING_KEY = "wmm.pluginOAuth.pending";

/** Refresh this long before expiry so a request never races the deadline. */
const REFRESH_SKEW_MS = 60_000;

export interface PluginOAuthTokens {
  accessToken: string;
  refreshToken?: string;
  /** Epoch milliseconds, or undefined when the provider sent no lifetime. */
  expiresAt?: number;
}

interface PendingAuthorize {
  pluginId: string;
  state: string;
  codeVerifier: string;
  /**
   * The values the authorize request was built from.
   *
   * A source plugin collects its client id in the add form's `provider.config`,
   * which is never written to the plugin's settings row. Reading settings on
   * the callback therefore expanded `{clientId}` to an empty string and the
   * token endpoint answered 400. Carrying the values across the redirect keeps
   * the exchange using exactly what the authorize request used.
   */
  values?: Record<string, string | undefined>;
}

/** Base64url without padding, as PKCE and JWT segments require. */
function base64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** A high-entropy PKCE code verifier (43–128 characters, unreserved set). */
export function createCodeVerifier(): string {
  return base64Url(crypto.getRandomValues(new Uint8Array(64)));
}

/** `BASE64URL(SHA256(verifier))`, the S256 challenge. */
export async function createCodeChallenge(verifier: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(verifier)
  );
  return base64Url(new Uint8Array(digest));
}

/**
 * The app's own callback route, absolute so it matches the provider's list.
 *
 * Some providers reject the hostname `localhost` outright: a redirect URI must
 * be `https://`, with http allowed only for a loopback IP literal. So a dev
 * origin on `localhost` is rewritten to `127.0.0.1` with the same port, which
 * is the form the dashboard accepts. Any other host keeps its own origin and
 * must already be https.
 */
export function pluginOAuthRedirectUri(): string {
  const url = new URL(
    `${import.meta.env.BASE_URL}oauth/callback`,
    getOAuthEnvironment().appOrigin()
  );

  if (url.hostname === "localhost") url.hostname = "127.0.0.1";

  return url.toString();
}

function readPending(): PendingAuthorize | null {
  try {
    const raw = getOAuthEnvironment().readPending();
    return raw ? (JSON.parse(raw) as PendingAuthorize) : null;
  } catch {
    return null;
  }
}

function writePending(pending: PendingAuthorize | null): void {
  try {
    getOAuthEnvironment().writePending(
      pending ? JSON.stringify(pending) : null
    );
  } catch {
    // storage-restricted context; the flow still works within one page load
  }
}

/**
 * Build the authorize URL and park the PKCE verifier for the return trip.
 *
 * `state` is a random value echoed back by the provider; comparing it on the
 * callback is what stops a code minted for another session being replayed.
 */
export async function beginPluginOAuth(
  pluginId: string,
  oauth: PluginMetadataOAuthDescriptor,
  values: Record<string, string | undefined>
): Promise<string> {
  const clientId = values[oauth.clientIdSetting];
  if (!clientId) {
    throw new Error(`Set "${oauth.clientIdSetting}" before connecting.`);
  }

  const codeVerifier = createCodeVerifier();
  const codeChallenge = await createCodeChallenge(codeVerifier);
  const state = base64Url(crypto.getRandomValues(new Uint8Array(16)));

  writePending({ pluginId, state, codeVerifier, values });

  const url = new URL(oauth.authorizeUrl);
  url.searchParams.set("client_id", clientId);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("redirect_uri", pluginOAuthRedirectUri());
  url.searchParams.set("code_challenge_method", "S256");
  url.searchParams.set("code_challenge", codeChallenge);
  url.searchParams.set("state", state);
  if (oauth.scopes?.length) {
    url.searchParams.set("scope", oauth.scopes.join(" "));
  }
  for (const [key, value] of Object.entries(oauth.authorizeParams ?? {})) {
    url.searchParams.set(key, value);
  }

  return url.toString();
}

/** The plugin id of the attempt awaiting its callback, or null. */
export function pendingPluginOAuthId(): string | null {
  return readPending()?.pluginId ?? null;
}

async function requestTokens(
  oauth: PluginMetadataOAuthDescriptor,
  body: string,
  values: Record<string, string | undefined>
): Promise<PluginOAuthTokens> {
  const response = await fetch(oauth.tokenUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      ...expandHeaders(oauth.tokenHeaders, values),
    },
    body,
  });

  if (!response.ok) {
    throw new Error(`Token request failed (${response.status})`);
  }

  const data: unknown = await response.json();
  const accessToken = readPath(data, oauth.tokenPath ?? "access_token");
  if (typeof accessToken !== "string" || !accessToken) {
    throw new Error("Token response has no access token.");
  }

  const refreshToken = readPath(data, oauth.refreshTokenPath ?? "refresh_token");
  const expiresIn = readPath(data, oauth.expiresInPath ?? "expires_in");

  return {
    accessToken,
    refreshToken:
      typeof refreshToken === "string" && refreshToken
        ? refreshToken
        : undefined,
    expiresAt:
      typeof expiresIn === "number" && Number.isFinite(expiresIn)
        ? Date.now() + expiresIn * 1000
        : undefined,
  };
}

/**
 * Exchange the callback's code for tokens and store them.
 *
 * Returns the plugin id that was connected so the caller can report which
 * provider finished.
 */
export async function completePluginOAuth(
  code: string,
  state: string,
  values: Record<string, string | undefined>
): Promise<string> {
  const pending = readPending();
  if (!pending) {
    throw new Error("No authorization is in progress.");
  }
  if (pending.state !== state) {
    throw new Error("The authorization response did not match this request.");
  }

  writePending(null);

  const plugin = await getPluginManager().get(pending.pluginId);
  const provider = plugin?.manifest.provider;
  // A source provider declares the same `oauth` block as a metadata provider,
  // so both kinds have to be accepted here; checking only for a metadata
  // provider rejected every source plugin with "no longer declares".
  const oauth =
    provider && "oauth" in provider ? provider.oauth : undefined;
  if (!oauth) {
    throw new Error("This plugin no longer declares an OAuth flow.");
  }

  const body = expandTemplate(oauth.tokenBody, {
    ...values,
    ...pending.values,
    code,
    codeVerifier: pending.codeVerifier,
    redirectUri: pluginOAuthRedirectUri(),
  });

  const tokens = await requestTokens(oauth, body, {
    ...values,
    ...pending.values,
  });
  await oauthSecrets.setSecret(pending.pluginId, JSON.stringify(tokens));

  return pending.pluginId;
}

/** Stored tokens for a plugin, or null when it was never connected. */
export async function getPluginOAuthTokens(
  pluginId: string
): Promise<PluginOAuthTokens | null> {
  const raw = await oauthSecrets.getSecret(pluginId);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as PluginOAuthTokens;
  } catch {
    return null;
  }
}

/** Whether a plugin holds tokens, without exposing them. */
export async function hasPluginOAuthTokens(pluginId: string): Promise<boolean> {
  return (await getPluginOAuthTokens(pluginId)) !== null;
}

/** Forget a plugin's tokens, so the next search asks for authorization. */
export async function clearPluginOAuthTokens(pluginId: string): Promise<void> {
  await oauthSecrets.deleteSecret(pluginId);
}

/**
 * A usable access token, refreshing it when it is close to expiry.
 *
 * A provider that sent no lifetime is treated as non-expiring: the token is
 * used until a request rejects it, which surfaces as a normal search error.
 */
export async function getPluginOAuthAccessToken(
  pluginId: string,
  oauth: PluginMetadataOAuthDescriptor,
  values: Record<string, string | undefined>
): Promise<string> {
  const tokens = await getPluginOAuthTokens(pluginId);
  if (!tokens) {
    throw new Error("Connect this provider before searching.");
  }

  const fresh =
    tokens.expiresAt === undefined ||
    tokens.expiresAt - REFRESH_SKEW_MS > Date.now();
  if (fresh) return tokens.accessToken;

  if (!tokens.refreshToken) {
    throw new Error("The authorization expired. Connect the provider again.");
  }

  const body = expandTemplate(oauth.refreshBody, {
    ...values,
    refreshToken: tokens.refreshToken,
  });
  const refreshed = await requestTokens(oauth, body, values);

  // A refresh response may omit the refresh token; keep the one we have.
  const next: PluginOAuthTokens = {
    ...refreshed,
    refreshToken: refreshed.refreshToken ?? tokens.refreshToken,
  };
  await oauthSecrets.setSecret(pluginId, JSON.stringify(next));

  return next.accessToken;
}

/**
 * The auth header for a provider request, whichever flow it declares.
 *
 * `oauth` wins when both are present: an interactive authorization is the
 * stronger claim, and a manifest that lists both is asking for the user's
 * account rather than an app token.
 */
export async function resolvePluginAuthHeaderForProvider(
  pluginId: string | undefined,
  descriptor: {
    name: string;
    auth?: PluginMetadataAuthDescriptor;
    oauth?: PluginMetadataOAuthDescriptor;
  },
  values: Record<string, string | undefined>
): Promise<{ header: string; value: string } | undefined> {
  if (descriptor.oauth) {
    if (!pluginId) {
      throw new Error(`${descriptor.name} needs an installed plugin id.`);
    }
    const token = await getPluginOAuthAccessToken(
      pluginId,
      descriptor.oauth,
      values
    );
    return { header: "Authorization", value: `Bearer ${token}` };
  }

  return resolvePluginAuthHeader(descriptor.auth, descriptor.name, values);
}
