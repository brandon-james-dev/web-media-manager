import type { MusicSource } from "@/models";
import type { RemoteSourceConfig } from "@/core/contracts";
import type { PluginSourceProviderDescriptor } from "@/core/plugins";
import { allMusicSourceStrategies, musicSourceStrategies } from ".";
import { getPluginSourceProvider } from "./plugin/pluginSourceRegistry";
import { PluginSourceStrategy } from "./plugin/PluginSourceStrategy";
import { resolvePluginAuthHeaderForProvider } from "@/lib/metadata-providers/plugin/pluginOAuth";
import type { IMusicSourceStrategy } from "./IMusicSourceStrategy";

/**
 * Generic config for an in-flight music-source import (bulk import /
 * thumbnail generation job payloads). Carries the source's own config plus
 * any transient auth secret, resolved on the main thread because web
 * workers can't read localStorage secrets.
 *
 * This is deliberately source-agnostic: a future source kind contributes its
 * config and (if it has one) a secret here, and the collectors/workers read
 * what they need generically instead of taking a subsonic-specific param.
 */
export interface MusicSourceImportConfig {
  sourceId: string;
  config: RemoteSourceConfig | undefined;
  secret?: string;
  /**
   * A plugin source's descriptor. The worker has no plugin store, so the
   * enqueueing strategy carries the descriptor it already holds into the job
   * payload and the worker builds the strategy from it.
   */
  sourceProvider?: PluginSourceProviderDescriptor;
  /**
   * A pre-resolved `Authorization` header value, e.g. `Bearer <token>`.
   *
   * The OAuth token lives in the encrypted secret store, which is backed by
   * `localStorage` — unavailable in a worker, where the read silently returns
   * nothing and the import reported "Connect this provider before searching"
   * for a source that was in fact connected. Resolving here, on the main
   * thread, and carrying the header across keeps the worker free of secrets
   * storage while still authenticating its requests.
   */
  authHeader?: string;
}

/**
 * Resolve the generic import config for a music source. Reads the source's
 * own config and any per-kind auth secret (e.g. Subsonic's password in
 * localStorage). Called on the main thread so the secret is available;
 * pass the result to worker jobs that need it.
 */
export async function getMusicSourceImportConfig(
  source: MusicSource
): Promise<MusicSourceImportConfig> {
  return {
    sourceId: source.id,
    config:
      source.kind === "subsonic" || source.kind === "server"
        ? source.config
        : undefined,
    secret: await getSecretForSource(source),
    // A worker has no plugin store, so carry the descriptor across. Without it
    // the worker cannot build a collector for a plugin source and the import
    // cancels silently, leaving the source with no songs.
    ...(source.kind === "plugin"
      ? {
          sourceProvider: getPluginSourceProvider(source.providerId)?.descriptor,
          ...(await resolveImportAuthHeader(source)),
        }
      : {}),
  };
}

/**
 * Resolve a plugin source's `Authorization` header on the main thread.
 *
 * Returns an empty object when the plugin declares no auth, so the spread
 * adds nothing. A missing token throws here rather than in the worker, where
 * the message would be misleading.
 */
async function resolveImportAuthHeader(
  source: MusicSource
): Promise<{ authHeader?: string }> {
  if (source.kind !== "plugin") return {};

  const entry = getPluginSourceProvider(source.providerId);
  const oauth = entry?.descriptor.oauth;
  if (!entry || !oauth) return {};

  const resolved = await resolvePluginAuthHeaderForProvider(
    entry.pluginId,
    { name: entry.descriptor.name, oauth },
    { ...(source.config as Record<string, string> | undefined) }
  );
  return resolved ? { authHeader: resolved.value } : {};
}

/** Resolve a source kind's auth secret via its strategy (main thread). */
async function getSecretForSource(
  source: MusicSource
): Promise<string | undefined> {
  return (await getStrategy(source.kind)?.getSecret?.(source)) ?? undefined;
}

/** Find the strategy for a source kind, or null when unsupported. */
export function getStrategy(
  kind: MusicSource["kind"],
  sourceProvider?: PluginSourceProviderDescriptor,
  pluginId?: string
): IMusicSourceStrategy | null {
  if (kind === "plugin") {
    return sourceProvider
      ? new PluginSourceStrategy(sourceProvider, pluginId ?? "")
      : null;
  }
  return musicSourceStrategies.find((s) => s.kind === kind) ?? null;
}

/**
 * Find the strategy that serves one configured source.
 *
 * Plugin sources resolve through the installed-provider registry, so playback
 * and resync reach a plugin's strategy the same way they reach a built-in one.
 */
export function getStrategyForSource(
  source: MusicSource
): IMusicSourceStrategy | null {
  if (source.kind === "plugin") {
    const entry = getPluginSourceProvider(source.providerId);
    return entry
      ? new PluginSourceStrategy(entry.descriptor, entry.pluginId)
      : null;
  }
  return allMusicSourceStrategies.find((s) => s.kind === source.kind) ?? null;
}
