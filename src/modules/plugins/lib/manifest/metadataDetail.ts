import type {
  PluginMetadataDetailDescriptor,
  PluginMetadataDetailFieldMap,
} from "@/core/plugins/contracts/PluginProvider";
import { METADATA_FIELD_KEYS } from "./constants";
import { isRecord, readString } from "./readers";
import type { ManifestIssue } from "./types";

/** Validate the optional per-record detail request on a metadata provider. */
export function validateMetadataDetail(
  raw: unknown,
  issues: ManifestIssue[],
): PluginMetadataDetailDescriptor | undefined {
  if (raw === undefined) {
    return undefined;
  }
  if (!isRecord(raw)) {
    issues.push({
      code: "provider-invalid",
      severity: "error",
      field: "provider.search.detail",
      message: "`provider.search.detail` must be an object.",
    });
    return undefined;
  }

  const url = readString(raw, "url");
  if (!url || !url.startsWith("https://")) {
    issues.push({
      code: "provider-invalid",
      severity: "error",
      field: "provider.search.detail.url",
      message: "`provider.search.detail.url` must be an absolute https:// URL.",
    });
  }

  const headers: Record<string, string> = {};
  if (raw.headers !== undefined) {
    if (!isRecord(raw.headers)) {
      issues.push({
        code: "provider-invalid",
        severity: "error",
        field: "provider.search.detail.headers",
        message: "`provider.search.detail.headers` must be an object.",
      });
    } else {
      for (const [header, value] of Object.entries(raw.headers)) {
        if (typeof value !== "string") {
          issues.push({
            code: "provider-invalid",
            severity: "error",
            field: `provider.search.detail.headers.${header}`,
            message: "Each header value must be a string.",
          });
        } else {
          headers[header] = value;
        }
      }
    }
  }

  const fieldsRaw = raw.fields;
  if (!isRecord(fieldsRaw)) {
    issues.push({
      code: "provider-invalid",
      severity: "error",
      field: "provider.search.detail.fields",
      message: "`provider.search.detail.fields` must be an object.",
    });
    return undefined;
  }

  const fields: Partial<PluginMetadataDetailFieldMap> = {};
  for (const key of METADATA_FIELD_KEYS) {
    if (key === "title" || key === "artist") {
      continue;
    }
    const value = fieldsRaw[key];
    if (value === undefined) {
      continue;
    }
    if (typeof value !== "string" || !value.trim()) {
      issues.push({
        code: "provider-invalid",
        severity: "error",
        field: `provider.search.detail.fields.${key}`,
        message: "Each mapped field must be a non-empty JSON field name.",
      });
    } else {
      fields[key] = value.trim();
    }
  }

  if (!url) {
    return undefined;
  }

  return {
    url,
    ...(Object.keys(headers).length ? { headers } : {}),
    fields,
  };
}
