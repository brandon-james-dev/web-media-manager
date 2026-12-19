import type {
  PluginMetadataAuthDescriptor,
  PluginMetadataOAuthDescriptor,
} from "@/core/plugins/contracts/PluginProvider";
import { isRecord, readHeaders, readString } from "./readers";
import type { ManifestIssue } from "./types";

/** Validate the optional token-exchange block on a metadata provider. */
export function validateMetadataAuth(
  raw: unknown,
  issues: ManifestIssue[],
): PluginMetadataAuthDescriptor | undefined {
  if (raw === undefined) {
    return undefined;
  }
  if (!isRecord(raw)) {
    issues.push({
      code: "provider-invalid",
      severity: "error",
      field: "provider.auth",
      message: "`provider.auth` must be an object.",
    });
    return undefined;
  }

  const url = readString(raw, "url");
  if (!url || !url.startsWith("https://")) {
    issues.push({
      code: "provider-invalid",
      severity: "error",
      field: "provider.auth.url",
      message: "`provider.auth.url` must be an absolute https:// URL.",
    });
  }

  let method: "GET" | "POST" | undefined;
  if (raw.method !== undefined) {
    if (raw.method !== "GET" && raw.method !== "POST") {
      issues.push({
        code: "provider-invalid",
        severity: "error",
        field: "provider.auth.method",
        message: "`provider.auth.method` must be GET or POST.",
      });
    } else {
      method = raw.method;
    }
  }

  const headers = readHeaders(raw.headers, "provider.auth.headers", issues);
  const body = readString(raw, "body");

  const tokenPath = readString(raw, "tokenPath");
  if (!tokenPath) {
    issues.push({
      code: "provider-invalid",
      severity: "error",
      field: "provider.auth.tokenPath",
      message: "`provider.auth.tokenPath` is required.",
    });
  }

  const header = readString(raw, "header");
  const prefix = readString(raw, "prefix");

  if (!url || !tokenPath) {
    return undefined;
  }

  return {
    url,
    ...(method ? { method } : {}),
    ...(headers ? { headers } : {}),
    ...(body ? { body } : {}),
    tokenPath,
    ...(header ? { header } : {}),
    ...(prefix !== undefined ? { prefix } : {}),
  };
}

/**
 * Validate the optional interactive OAuth block on a metadata provider.
 *
 * Both endpoints must be absolute `https://` URLs: a token exchange over plain
 * HTTP would leak the code and the refresh token. The three body templates are
 * required because the host cannot guess a provider's grant encoding.
 */
export function validateMetadataOAuth(
  raw: unknown,
  issues: ManifestIssue[],
): PluginMetadataOAuthDescriptor | undefined {
  if (raw === undefined) {
    return undefined;
  }
  if (!isRecord(raw)) {
    issues.push({
      code: "provider-invalid",
      severity: "error",
      field: "provider.oauth",
      message: "`provider.oauth` must be an object.",
    });
    return undefined;
  }

  const authorizeUrl = readString(raw, "authorizeUrl");
  if (!authorizeUrl || !authorizeUrl.startsWith("https://")) {
    issues.push({
      code: "provider-invalid",
      severity: "error",
      field: "provider.oauth.authorizeUrl",
      message: "`provider.oauth.authorizeUrl` must be an absolute https:// URL.",
    });
  }

  const tokenUrl = readString(raw, "tokenUrl");
  if (!tokenUrl || !tokenUrl.startsWith("https://")) {
    issues.push({
      code: "provider-invalid",
      severity: "error",
      field: "provider.oauth.tokenUrl",
      message: "`provider.oauth.tokenUrl` must be an absolute https:// URL.",
    });
  }

  const clientIdSetting = readString(raw, "clientIdSetting");
  if (!clientIdSetting) {
    issues.push({
      code: "provider-invalid",
      severity: "error",
      field: "provider.oauth.clientIdSetting",
      message: "`provider.oauth.clientIdSetting` is required.",
    });
  }

  const tokenBody = readString(raw, "tokenBody");
  if (!tokenBody) {
    issues.push({
      code: "provider-invalid",
      severity: "error",
      field: "provider.oauth.tokenBody",
      message: "`provider.oauth.tokenBody` is required.",
    });
  }

  const refreshBody = readString(raw, "refreshBody");
  if (!refreshBody) {
    issues.push({
      code: "provider-invalid",
      severity: "error",
      field: "provider.oauth.refreshBody",
      message: "`provider.oauth.refreshBody` is required.",
    });
  }

  const scopes = Array.isArray(raw.scopes)
    ? raw.scopes.filter((scope): scope is string => typeof scope === "string" && !!scope.trim())
    : [];

  const authorizeParams = isRecord(raw.authorizeParams)
    ? Object.fromEntries(
        Object.entries(raw.authorizeParams).filter(
          (entry): entry is [string, string] => typeof entry[1] === "string",
        ),
      )
    : undefined;

  const tokenHeaders = readHeaders(raw.tokenHeaders, "provider.oauth.tokenHeaders", issues);

  const tokenPath = readString(raw, "tokenPath");
  const refreshTokenPath = readString(raw, "refreshTokenPath");
  const expiresInPath = readString(raw, "expiresInPath");

  if (!authorizeUrl || !tokenUrl || !clientIdSetting || !tokenBody || !refreshBody) {
    return undefined;
  }

  return {
    authorizeUrl,
    tokenUrl,
    ...(scopes.length ? { scopes } : {}),
    clientIdSetting,
    ...(authorizeParams && Object.keys(authorizeParams).length ? { authorizeParams } : {}),
    tokenBody,
    refreshBody,
    ...(tokenHeaders ? { tokenHeaders } : {}),
    ...(tokenPath ? { tokenPath } : {}),
    ...(refreshTokenPath ? { refreshTokenPath } : {}),
    ...(expiresInPath ? { expiresInPath } : {}),
  };
}
