import {
  PLUGIN_MANIFEST_FILE,
  type PluginKind,
  type VisualizerPluginManifest,
} from "@/core/plugins/contracts/PluginManifest";
import {
  getRuntimeDescriptor,
  isVisualizerRuntime,
  type VisualizerRuntime,
} from "@/core/plugins/contracts/VisualizerRuntime";
import { PLUGIN_ID_PATTERN, PLUGIN_KINDS, VERSION_PATTERN } from "./constants";
import { validateProvider } from "./provider";
import { isRecord, readString } from "./readers";
import type { ManifestIssue, ManifestValidationResult } from "./types";
import { validateSettings } from "./validateSettings";

export type {
  ManifestIssue,
  ManifestIssueCode,
  ManifestIssueSeverity,
  ManifestValidationResult,
} from "./types";

/**
 * Manifest validation.
 *
 * Runs before anything is written to storage, so an installed plugin is always
 * loadable: the runtime exists, the entry file is present with an extension the
 * runtime can execute, and every declared setting has a usable default.
 *
 * The per-kind provider blocks live beside this file: `sourceProvider.ts`,
 * `lyricsProvider.ts`, `metadataProvider.ts` (with `albumSearch.ts`,
 * `metadataDetail.ts` and `metadataAuth.ts` for its optional sub-blocks).
 */

function hasExtension(path: string, extensions: readonly string[]): boolean {
  const lower = path.toLowerCase();
  return extensions.some((extension) => lower.endsWith(extension));
}

export function validatePluginManifest(
  raw: unknown,
  archivePaths: readonly string[]
): ManifestValidationResult {
  const issues: ManifestIssue[] = [];

  if (!isRecord(raw)) {
    return {
      valid: false,
      issues: [
        {
          code: "manifest-not-object",
          severity: "error",
          message: `${PLUGIN_MANIFEST_FILE} must contain a JSON object.`,
        },
      ],
    };
  }

  const id = readString(raw, "id");
  if (!id || !PLUGIN_ID_PATTERN.test(id)) {
    issues.push({
      code: "id-invalid",
      severity: "error",
      field: "id",
      message:
        "`id` must be a lowercase slug (letters, digits, dots, dashes, underscores).",
    });
  }

  const name = readString(raw, "name");
  if (!name) {
    issues.push({
      code: "name-missing",
      severity: "error",
      field: "name",
      message: "`name` is required.",
    });
  }

  const version = readString(raw, "version");
  if (!version || !VERSION_PATTERN.test(version)) {
    issues.push({
      code: "version-invalid",
      severity: "error",
      field: "version",
      message: "`version` must be a semantic version such as 1.0.0.",
    });
  }

  const kindValue = readString(raw, "kind");
  let kind: PluginKind = "visualizer";
  if (kindValue) {
    if (!PLUGIN_KINDS.includes(kindValue as PluginKind)) {
      issues.push({
        code: "kind-invalid",
        severity: "error",
        field: "kind",
        message:
          "`kind` must be one of visualizer, theme, layout, lyrics, source.",
      });
    } else {
      kind = kindValue as PluginKind;
    }
  }
  const executable = kind === "visualizer";

  const runtimeValue = readString(raw, "runtime");
  let runtime: VisualizerRuntime | undefined;
  if (runtimeValue) {
    if (!isVisualizerRuntime(runtimeValue)) {
      issues.push({
        code: "runtime-unknown",
        severity: "error",
        field: "runtime",
        message:
          "`runtime` must be one of webgl-shader, canvas2d-typescript, wasm.",
      });
    } else if (!getRuntimeDescriptor(runtimeValue)?.implemented) {
      issues.push({
        code: "runtime-unsupported",
        severity: "error",
        field: "runtime",
        message: `The "${runtimeValue}" runtime is not available in this version of the app.`,
      });
    } else {
      runtime = runtimeValue;
    }
  } else if (executable) {
    issues.push({
      code: "runtime-unknown",
      severity: "error",
      field: "runtime",
      message: "`runtime` is required for visualizer plugins.",
    });
  }

  const entry = readString(raw, "entry");
  if (!entry) {
    if (executable) {
      issues.push({
        code: "entry-missing",
        severity: "error",
        field: "entry",
        message: "`entry` is required for visualizer plugins.",
      });
    }
  } else if (!archivePaths.includes(entry)) {
    issues.push({
      code: "entry-not-in-archive",
      severity: "error",
      field: "entry",
      message: `The entry file "${entry}" is not in the archive.`,
    });
  } else if (runtime) {
    const extensions = getRuntimeDescriptor(runtime)?.entryExtensions ?? [];
    if (!hasExtension(entry, extensions)) {
      issues.push({
        code: "entry-extension-mismatch",
        severity: "error",
        field: "entry",
        message: `"${entry}" is not a ${runtime} entry (expected ${extensions.join(", ")}).`,
      });
    }
  }

  const thumbnail = readString(raw, "thumbnail");
  if (thumbnail && !archivePaths.includes(thumbnail)) {
    issues.push({
      code: "thumbnail-not-in-archive",
      severity: "warning",
      field: "thumbnail",
      message: `The thumbnail "${thumbnail}" is not in the archive.`,
    });
  }

  const vertex = readString(raw, "vertex");
  if (vertex && !archivePaths.includes(vertex)) {
    issues.push({
      code: "vertex-not-in-archive",
      severity: "error",
      field: "vertex",
      message: `The vertex shader "${vertex}" is not in the archive.`,
    });
  }
  if (vertex && runtime && runtime !== "webgl-shader") {
    issues.push({
      code: "vertex-unused",
      severity: "warning",
      field: "vertex",
      message: "`vertex` is only used by the webgl-shader runtime.",
    });
  }

  const provider = validateProvider(raw.provider, kind, issues);

  const settings = validateSettings(raw.settings, issues);

  const valid = !issues.some((issue) => issue.severity === "error");
  if (!valid || !id || !name || !version) {
    return { valid: false, issues };
  }
  if (executable && (!runtime || !entry)) {
    return { valid: false, issues };
  }

  const manifest: VisualizerPluginManifest = {
    id,
    name,
    version,
    ...(runtime ? { runtime } : {}),
    ...(entry ? { entry } : {}),
    ...(thumbnail ? { thumbnail } : {}),
    ...(vertex ? { vertex } : {}),
    ...(readString(raw, "author") ? { author: readString(raw, "author") } : {}),
    ...(readString(raw, "description")
      ? { description: readString(raw, "description") }
      : {}),
    ...(readString(raw, "homepage")
      ? { homepage: readString(raw, "homepage") }
      : {}),
    ...(readString(raw, "license")
      ? { license: readString(raw, "license") }
      : {}),
    kind,
    ...(provider ? { provider } : {}),
    ...(settings ? { settings } : {}),
  };

  return { valid: true, manifest, issues };
}

export function parsePluginManifestJson(
  text: string,
  archivePaths: readonly string[]
): ManifestValidationResult {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return {
      valid: false,
      issues: [
        {
          code: "manifest-invalid-json",
          severity: "error",
          message: `${PLUGIN_MANIFEST_FILE} is not valid JSON.`,
        },
      ],
    };
  }

  return validatePluginManifest(raw, archivePaths);
}
