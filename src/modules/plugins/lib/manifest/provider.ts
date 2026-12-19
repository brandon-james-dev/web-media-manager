import type { PluginKind } from "@/core/plugins/contracts/PluginManifest";
import type { PluginProviderDescriptor } from "@/core/plugins/contracts/PluginProvider";
import { validateLyricsProvider } from "./lyricsProvider";
import { validateMetadataProvider } from "./metadataProvider";
import { isRecord } from "./readers";
import { validateSourceProvider } from "./sourceProvider";
import type { ManifestIssue } from "./types";

export function validateProvider(
  raw: unknown,
  kind: PluginKind,
  issues: ManifestIssue[],
): PluginProviderDescriptor | undefined {
  if (raw === undefined) {
    if (kind === "lyrics" || kind === "source" || kind === "metadata") {
      issues.push({
        code: "provider-missing",
        severity: "error",
        field: "provider",
        message: `\`provider\` is required for ${kind} plugins.`,
      });
    }
    return undefined;
  }

  if (!isRecord(raw)) {
    issues.push({
      code: "provider-invalid",
      severity: "error",
      field: "provider",
      message: "`provider` must be an object.",
    });
    return undefined;
  }

  if (kind === "source") {
    return validateSourceProvider(raw, issues);
  }

  if (kind === "metadata") {
    return validateMetadataProvider(raw, issues);
  }

  return validateLyricsProvider(raw, issues);
}
