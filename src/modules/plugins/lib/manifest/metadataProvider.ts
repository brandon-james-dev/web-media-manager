import type {
  PluginMetadataFieldMap,
  PluginMetadataProviderDescriptor,
  PluginMetadataQueryField,
} from "@/core/plugins/contracts/PluginProvider";
import { validateAlbumSearch } from "./albumSearch";
import { METADATA_FIELD_KEYS, METADATA_QUERY_FIELDS, PLUGIN_ID_PATTERN } from "./constants";
import { validateMetadataAuth, validateMetadataOAuth } from "./metadataAuth";
import { validateMetadataDetail } from "./metadataDetail";
import { isRecord, readString } from "./readers";
import type { ManifestIssue } from "./types";

export function validateMetadataProvider(
  raw: Record<string, unknown>,
  issues: ManifestIssue[],
): PluginMetadataProviderDescriptor | undefined {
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

  const description = readString(raw, "description");

  const search = raw.search;
  if (!isRecord(search)) {
    issues.push({
      code: "provider-invalid",
      severity: "error",
      field: "provider.search",
      message: "`provider.search` must be an object.",
    });
    return undefined;
  }

  const url = readString(search, "url");
  if (!url || !url.startsWith("https://")) {
    issues.push({
      code: "provider-invalid",
      severity: "error",
      field: "provider.search.url",
      message: "`provider.search.url` must be an absolute https:// URL.",
    });
  }

  const params: Partial<Record<PluginMetadataQueryField, string>> = {};
  if (search.params !== undefined) {
    if (!isRecord(search.params)) {
      issues.push({
        code: "provider-invalid",
        severity: "error",
        field: "provider.search.params",
        message: "`provider.search.params` must be an object.",
      });
    } else {
      for (const [field, value] of Object.entries(search.params)) {
        if (!METADATA_QUERY_FIELDS.includes(field as PluginMetadataQueryField)) {
          issues.push({
            code: "provider-invalid",
            severity: "error",
            field: `provider.search.params.${field}`,
            message: `Unknown query field "${field}"; expected ${METADATA_QUERY_FIELDS.join(", ")}.`,
          });
        } else if (typeof value !== "string" || !value.trim()) {
          issues.push({
            code: "provider-invalid",
            severity: "error",
            field: `provider.search.params.${field}`,
            message: "Each parameter name must be a non-empty string.",
          });
        } else {
          params[field as PluginMetadataQueryField] = value.trim();
        }
      }
    }
  }

  const query: Record<string, string> = {};
  if (search.query !== undefined) {
    if (!isRecord(search.query)) {
      issues.push({
        code: "provider-invalid",
        severity: "error",
        field: "provider.search.query",
        message: "`provider.search.query` must be an object.",
      });
    } else {
      for (const [key, value] of Object.entries(search.query)) {
        if (typeof value !== "string") {
          issues.push({
            code: "provider-invalid",
            severity: "error",
            field: `provider.search.query.${key}`,
            message: "Each literal query value must be a string.",
          });
        } else {
          query[key] = value;
        }
      }
    }
  }

  let searchMethod: "GET" | "POST" | undefined;
  if (search.method !== undefined) {
    if (search.method !== "GET" && search.method !== "POST") {
      issues.push({
        code: "provider-invalid",
        severity: "error",
        field: "provider.search.method",
        message: "`provider.search.method` must be GET or POST.",
      });
    } else {
      searchMethod = search.method;
    }
  }

  const searchBody = readString(search, "body");

  const headers: Record<string, string> = {};
  if (search.headers !== undefined) {
    if (!isRecord(search.headers)) {
      issues.push({
        code: "provider-invalid",
        severity: "error",
        field: "provider.search.headers",
        message: "`provider.search.headers` must be an object.",
      });
    } else {
      for (const [header, value] of Object.entries(search.headers)) {
        if (typeof value !== "string") {
          issues.push({
            code: "provider-invalid",
            severity: "error",
            field: `provider.search.headers.${header}`,
            message: "Each header value must be a string.",
          });
        } else {
          headers[header] = value;
        }
      }
    }
  }

  const resultsPath = readString(search, "resultsPath");

  const fieldsRaw = search.fields;
  if (!isRecord(fieldsRaw)) {
    issues.push({
      code: "provider-invalid",
      severity: "error",
      field: "provider.search.fields",
      message: "`provider.search.fields` must be an object.",
    });
    return undefined;
  }

  const fields: Partial<PluginMetadataFieldMap> = {};
  for (const key of METADATA_FIELD_KEYS) {
    const value = fieldsRaw[key];
    if (value === undefined) {
      continue;
    }
    if (typeof value !== "string" || !value.trim()) {
      issues.push({
        code: "provider-invalid",
        severity: "error",
        field: `provider.search.fields.${key}`,
        message: "Each mapped field must be a non-empty JSON field name.",
      });
    } else {
      fields[key] = value.trim();
    }
  }

  if (!fields.title) {
    issues.push({
      code: "provider-invalid",
      severity: "error",
      field: "provider.search.fields.title",
      message: "`provider.search.fields.title` is required.",
    });
  }
  if (!fields.artist) {
    issues.push({
      code: "provider-invalid",
      severity: "error",
      field: "provider.search.fields.artist",
      message: "`provider.search.fields.artist` is required.",
    });
  }

  const auth = validateMetadataAuth(raw.auth, issues);
  const oauth = validateMetadataOAuth(raw.oauth, issues);
  const albumSearch = validateAlbumSearch(raw.albumSearch, issues);
  const detail = validateMetadataDetail(search.detail, issues);

  if (!id || !name || !url || !fields.title || !fields.artist) {
    return undefined;
  }

  return {
    role: "metadata",
    id,
    name,
    ...(description ? { description } : {}),
    ...(albumSearch ? { albumSearch } : {}),
    search: {
      url,
      ...(Object.keys(params).length ? { params } : {}),
      ...(Object.keys(query).length ? { query } : {}),
      ...(searchMethod ? { method: searchMethod } : {}),
      ...(searchBody ? { body: searchBody } : {}),
      ...(Object.keys(headers).length ? { headers } : {}),
      ...(resultsPath ? { resultsPath } : {}),
      fields: fields as PluginMetadataFieldMap,
      ...(detail ? { detail } : {}),
    },
    ...(auth ? { auth } : {}),
    ...(oauth ? { oauth } : {}),
  };
}
