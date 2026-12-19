import type { VisualizerPluginManifest } from "@/core/plugins/contracts/PluginManifest";

export type ManifestIssueSeverity = "error" | "warning";

export type ManifestIssueCode =
  | "manifest-missing"
  | "manifest-invalid-json"
  | "manifest-not-object"
  | "id-invalid"
  | "name-missing"
  | "version-invalid"
  | "runtime-unknown"
  | "runtime-unsupported"
  | "entry-missing"
  | "entry-not-in-archive"
  | "entry-extension-mismatch"
  | "thumbnail-not-in-archive"
  | "vertex-not-in-archive"
  | "vertex-unused"
  | "kind-invalid"
  | "provider-missing"
  | "provider-invalid"
  | "settings-invalid"
  | "archive-invalid"
  | "already-installed"
  | "kind-mismatch";

export interface ManifestIssue {
  code: ManifestIssueCode;
  severity: ManifestIssueSeverity;
  message: string;
  field?: string;
}

export interface ManifestValidationResult {
  valid: boolean;
  manifest?: VisualizerPluginManifest;
  issues: ManifestIssue[];
}
