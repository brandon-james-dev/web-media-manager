import type {
  PluginSourceConfigField,
  PluginSourceFieldMap,
  PluginSourceProviderDescriptor,
} from "@/core/plugins/contracts/PluginProvider";
import {
  PLUGIN_ID_PATTERN,
  SETTING_KEY_PATTERN,
  SOURCE_FIELD_KEYS,
  SOURCE_REQUIRED_FIELDS,
} from "./constants";
import { validateMetadataOAuth } from "./metadataAuth";
import { isRecord, readHeaders, readString } from "./readers";
import type { ManifestIssue } from "./types";

/** True when a URL is absolute https, or a template over `{baseUrl}`. */
function isHttpsOrTemplateUrl(url: string): boolean {
  return (
    url.startsWith("https://") ||
    url.includes("{baseUrl}") ||
    // A stream URL taken from the record itself, e.g. a provider's preview
    // link. The value comes from the library response, not from the manifest,
    // and `resolveSongBytes` refuses a non-https result.
    url.includes("{streamUrl}")
  );
}

function validateSourceConfig(
  raw: unknown,
  issues: ManifestIssue[],
): PluginSourceConfigField[] | undefined {
  if (raw === undefined) {
    return undefined;
  }
  if (!Array.isArray(raw)) {
    issues.push({
      code: "provider-invalid",
      severity: "error",
      field: "provider.config",
      message: "`provider.config` must be an array of field descriptors.",
    });
    return undefined;
  }

  const fields: PluginSourceConfigField[] = [];
  const keys = new Set<string>();

  for (const [index, entry] of raw.entries()) {
    const field = `provider.config[${index}]`;
    if (!isRecord(entry)) {
      issues.push({
        code: "provider-invalid",
        severity: "error",
        field,
        message: `${field} must be an object.`,
      });
      continue;
    }

    const key = readString(entry, "key");
    const label = readString(entry, "label");
    if (!key || !SETTING_KEY_PATTERN.test(key)) {
      issues.push({
        code: "provider-invalid",
        severity: "error",
        field,
        message: `${field}.key must start with a letter and contain only letters, digits, "_" or "-".`,
      });
      continue;
    }
    if (keys.has(key)) {
      issues.push({
        code: "provider-invalid",
        severity: "error",
        field,
        message: `Config key "${key}" is declared more than once.`,
      });
      continue;
    }
    keys.add(key);

    if (!label) {
      issues.push({
        code: "provider-invalid",
        severity: "error",
        field,
        message: `${field}.label is required.`,
      });
      continue;
    }

    const placeholder = readString(entry, "placeholder");
    fields.push({
      key,
      label,
      ...(placeholder ? { placeholder } : {}),
      ...(entry.required === true ? { required: true } : {}),
      ...(entry.secret === true ? { secret: true } : {}),
    });
  }

  return fields.length ? fields : undefined;
}

export function validateSourceProvider(
  raw: Record<string, unknown>,
  issues: ManifestIssue[],
): PluginSourceProviderDescriptor | undefined {
  const id = readString(raw, "id");
  if (!id || !PLUGIN_ID_PATTERN.test(id)) {
    issues.push({
      code: "provider-invalid",
      severity: "error",
      field: "provider.id",
      message:
        "`provider.id` must be a lowercase slug (letters, digits, dots, dashes, underscores).",
    });
  }

  const name = readString(raw, "name");
  if (!name) {
    issues.push({
      code: "provider-invalid",
      severity: "error",
      field: "provider.name",
      message: "`provider.name` is required.",
    });
  }

  const config = validateSourceConfig(raw.config, issues);

  const library = raw.library;
  if (!isRecord(library)) {
    issues.push({
      code: "provider-invalid",
      severity: "error",
      field: "provider.library",
      message: "`provider.library` must be an object.",
    });
    return undefined;
  }

  const libraryUrl = readString(library, "url");
  if (!libraryUrl || !isHttpsOrTemplateUrl(libraryUrl)) {
    issues.push({
      code: "provider-invalid",
      severity: "error",
      field: "provider.library.url",
      message:
        "`provider.library.url` must be an absolute https:// URL or a template using {baseUrl}.",
    });
  }

  const libraryHeaders = readHeaders(library.headers, "provider.library.headers", issues);
  const resultsPath = readString(library, "resultsPath");
  const recordTag = readString(library, "recordTag");
  const durationUnit = readString(library, "durationUnit") === "ms" ? ("ms" as const) : undefined;
  const body = readString(library, "body");

  let method: "GET" | "PROPFIND" | undefined;
  if (library.method !== undefined) {
    if (library.method !== "GET" && library.method !== "PROPFIND") {
      issues.push({
        code: "provider-invalid",
        severity: "error",
        field: "provider.library.method",
        message: "`provider.library.method` must be GET or PROPFIND.",
      });
    } else {
      method = library.method;
    }
  }

  const fieldsRaw = library.fields;
  if (!isRecord(fieldsRaw)) {
    issues.push({
      code: "provider-invalid",
      severity: "error",
      field: "provider.library.fields",
      message: "`provider.library.fields` must be an object.",
    });
    return undefined;
  }

  const fields: Partial<PluginSourceFieldMap> = {};
  for (const key of SOURCE_FIELD_KEYS) {
    const value = fieldsRaw[key];
    if (value === undefined) {
      continue;
    }
    if (typeof value !== "string" || !value.trim()) {
      issues.push({
        code: "provider-invalid",
        severity: "error",
        field: `provider.library.fields.${key}`,
        message: "Each mapped field must be a non-empty JSON field name.",
      });
    } else {
      fields[key] = value.trim();
    }
  }

  for (const key of SOURCE_REQUIRED_FIELDS) {
    if (!fields[key]) {
      issues.push({
        code: "provider-invalid",
        severity: "error",
        field: `provider.library.fields.${key}`,
        message: `\`provider.library.fields.${key}\` is required.`,
      });
    }
  }

  let stream: PluginSourceProviderDescriptor["stream"];
  if (raw.stream !== undefined) {
    if (!isRecord(raw.stream)) {
      issues.push({
        code: "provider-invalid",
        severity: "error",
        field: "provider.stream",
        message: "`provider.stream` must be an object.",
      });
    } else {
      const streamUrl = readString(raw.stream, "url");
      if (!streamUrl || !isHttpsOrTemplateUrl(streamUrl)) {
        issues.push({
          code: "provider-invalid",
          severity: "error",
          field: "provider.stream.url",
          message:
            "`provider.stream.url` must be an absolute https:// URL or a template using {baseUrl}.",
        });
      } else {
        const headers = readHeaders(raw.stream.headers, "provider.stream.headers", issues);
        stream = { url: streamUrl, ...(headers ? { headers } : {}) };
      }
    }
  }

  if (!id || !name || !libraryUrl || !SOURCE_REQUIRED_FIELDS.every((key) => fields[key])) {
    return undefined;
  }

  const description = readString(raw, "description");
  const oauth = validateMetadataOAuth(raw.oauth, issues);

  return {
    id,
    name,
    ...(description ? { description } : {}),
    ...(config ? { config } : {}),
    library: {
      url: libraryUrl,
      ...(method ? { method } : {}),
      ...(body ? { body } : {}),
      ...(libraryHeaders ? { headers: libraryHeaders } : {}),
      ...(resultsPath ? { resultsPath } : {}),
      ...(recordTag ? { recordTag } : {}),
      ...(durationUnit ? { durationUnit } : {}),
      fields: fields as PluginSourceFieldMap,
    },
    ...(stream ? { stream } : {}),
    ...(oauth ? { oauth } : {}),
  };
}
